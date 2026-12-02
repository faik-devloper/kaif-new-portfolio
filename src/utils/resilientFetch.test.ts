import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchJsonWithFallback,
  resetResilientFetchCaches,
} from './resilientFetch';

test('fetchJsonWithFallback deduplicates concurrent GET requests and caches result', async () => {
  resetResilientFetchCaches();
  let calls = 0;

  const mockFetch = (async () => {
    calls += 1;
    return new Response(JSON.stringify({ configured: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as unknown as typeof fetch;

  const [a, b] = await Promise.all([
    fetchJsonWithFallback<{ configured: boolean }>('/api/contact/status', {
      fetchImpl: mockFetch,
      cacheTtlMs: 10_000,
    }),
    fetchJsonWithFallback<{ configured: boolean }>('/api/contact/status', {
      fetchImpl: mockFetch,
      cacheTtlMs: 10_000,
    }),
  ]);

  assert.equal(calls, 1);
  assert.equal(a.ok, true);
  assert.equal(a.data?.configured, true);
  assert.equal(b.data?.configured, true);

  const c = await fetchJsonWithFallback<{ configured: boolean }>('/api/contact/status', {
    fetchImpl: mockFetch,
    cacheTtlMs: 10_000,
  });
  assert.equal(calls, 1);
  assert.equal(c.fromCache, true);
});

test('fetchJsonWithFallback handles plain-text HTTP 429 Rate exceeded with bounded backoff and cooldown', async () => {
  resetResilientFetchCaches();
  let calls = 0;
  let nowMs = 1_000;
  const delays: number[] = [];

  const mockFetch = (async () => {
    calls += 1;
    return new Response('Rate exceeded', {
      status: 429,
      headers: { 'Retry-After': '2' },
    });
  }) as unknown as typeof fetch;

  const res = await fetchJsonWithFallback('/api/contact', {
    method: 'POST',
    body: '{}',
    fetchImpl: mockFetch,
    maxRetries: 2,
    baseDelayMs: 200,
    maxDelayMs: 5000,
    rateLimitCooldownMs: 10_000,
    nowFn: () => nowMs,
    sleepFn: async (ms) => {
      delays.push(ms);
    },
  });

  // 1 initial + 2 bounded retries = 3 calls max (never infinite)
  assert.equal(calls, 3);
  assert.equal(delays.length, 2);
  assert.equal(delays[0], 2000);
  assert.equal(res.ok, false);
  assert.equal(res.rateLimited, true);
  assert.equal(res.status, 429);

  // Subsequent immediate call respects cooldown without hitting network again
  const second = await fetchJsonWithFallback('/api/contact', {
    method: 'POST',
    body: '{}',
    fetchImpl: mockFetch,
    nowFn: () => nowMs + 500,
  });
  assert.equal(calls, 3);
  assert.equal(second.rateLimited, true);

  // Once cooldown expires, network call resumes cleanly
  nowMs += 20_000;
  const recoveringFetch = (async () => {
    calls += 1;
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as unknown as typeof fetch;

  const third = await fetchJsonWithFallback<{ ok: boolean }>('/api/contact', {
    method: 'POST',
    body: '{}',
    fetchImpl: recoveringFetch,
    nowFn: () => nowMs,
  });
  assert.equal(calls, 4);
  assert.equal(third.ok, true);
});

test('fetchJsonWithFallback stops immediately on quota exhaustion without retrying', async () => {
  resetResilientFetchCaches();
  let calls = 0;

  const mockFetch = (async () => {
    calls += 1;
    return new Response(
      JSON.stringify({
        code: 'RESOURCE_EXHAUSTED',
        message: 'Quota exceeded for AIzaSyDummyLeakKey12345678901234',
      }),
      { status: 429 },
    );
  }) as unknown as typeof fetch;

  const res = await fetchJsonWithFallback('/api/optional-ai', {
    method: 'POST',
    body: '{}',
    fetchImpl: mockFetch,
    maxRetries: 3,
    fallbackData: { fallback: true },
  });

  assert.equal(calls, 1);
  assert.equal(res.ok, false);
  assert.equal(res.quotaExceeded, true);
  assert.equal(res.errorMessage?.includes('AIza'), false);
});
