import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyApiFailure,
  computeBackoffDelayMs,
  parseRetryAfterMs,
  sanitizeApiErrorMessage,
  shouldRetryApiFailure,
} from './rateLimitPolicy';

test('sanitizeApiErrorMessage redacts Gemini, Resend, Bearer, and query key tokens', () => {
  const sample =
    'Request failed for https://example.com?key=AIzaSyTestSecretKey1234567890 with Authorization: Bearer secret-jwt-token and sk-proj-1234567890abcdef and re_1234567890abcdef';
  const clean = sanitizeApiErrorMessage(sample);
  assert.equal(clean.includes('AIza'), false);
  assert.equal(clean.includes('secret-jwt-token'), false);
  assert.equal(clean.includes('sk-proj-1234567890abcdef'), false);
  assert.equal(clean.includes('re_1234567890abcdef'), false);
  assert.equal(clean.includes('[REDACTED]'), true);
});

test('parseRetryAfterMs parses numeric seconds and HTTP-dates safely', () => {
  assert.equal(parseRetryAfterMs('3', 1000), 3000);
  assert.equal(parseRetryAfterMs('120', 1000, 10_000), 10_000);
  assert.equal(parseRetryAfterMs('invalid'), null);
  assert.equal(parseRetryAfterMs(null), null);

  const futureIso = new Date(10_000 + 4500).toUTCString();
  const parsed = parseRetryAfterMs(futureIso, 10_000, 30_000);
  assert.ok(parsed !== null && parsed >= 3500 && parsed <= 5500);
});

test('classifyApiFailure separates rate_limit, quota_exhausted, transient, and client_error', () => {
  assert.equal(
    classifyApiFailure({ status: 429, errorMessage: 'Rate exceeded' }),
    'rate_limit',
  );
  assert.equal(
    classifyApiFailure({
      status: 429,
      errorCode: 'RESOURCE_EXHAUSTED',
      errorMessage: 'Quota exceeded for metric',
    }),
    'quota_exhausted',
  );
  assert.equal(classifyApiFailure({ status: 503 }), 'transient');
  assert.equal(classifyApiFailure({ status: 400 }), 'client_error');
});

test('shouldRetryApiFailure bounds retries and never retries quota exhaustion', () => {
  assert.equal(
    shouldRetryApiFailure({ classification: 'rate_limit', attempt: 0, maxRetries: 2 }),
    true,
  );
  assert.equal(
    shouldRetryApiFailure({ classification: 'rate_limit', attempt: 2, maxRetries: 2 }),
    false,
  );
  assert.equal(
    shouldRetryApiFailure({ classification: 'quota_exhausted', attempt: 0, maxRetries: 3 }),
    false,
  );
  assert.equal(
    shouldRetryApiFailure({ classification: 'client_error', attempt: 0, maxRetries: 3 }),
    false,
  );
});

test('computeBackoffDelayMs grows exponentially within maxDelayMs and honors Retry-After', () => {
  const d0 = computeBackoffDelayMs({ attempt: 0, baseDelayMs: 500, maxDelayMs: 4000, jitterRatio: 0 });
  const d1 = computeBackoffDelayMs({ attempt: 1, baseDelayMs: 500, maxDelayMs: 4000, jitterRatio: 0 });
  const d2 = computeBackoffDelayMs({ attempt: 2, baseDelayMs: 500, maxDelayMs: 4000, jitterRatio: 0 });
  const d3 = computeBackoffDelayMs({ attempt: 3, baseDelayMs: 500, maxDelayMs: 4000, jitterRatio: 0 });

  assert.equal(d0, 500);
  assert.equal(d1, 1000);
  assert.equal(d2, 2000);
  assert.equal(d3, 4000);

  const honored = computeBackoffDelayMs({
    attempt: 0,
    baseDelayMs: 500,
    maxDelayMs: 5000,
    retryAfterMs: 3200,
    jitterRatio: 0,
  });
  assert.equal(honored, 3200);
});
