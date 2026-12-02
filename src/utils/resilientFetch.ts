import {
  classifyApiFailure,
  computeBackoffDelayMs,
  parseRetryAfterMs,
  sanitizeApiErrorMessage,
  shouldRetryApiFailure,
  type ApiFailureKind,
} from './rateLimitPolicy';

export interface ResilientFetchOptions<T> {
  fetchImpl?: typeof fetch;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
  /** Maximum number of retries after the initial attempt (hard-capped at 3). */
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  /** Cooldown window enforced locally after HTTP 429 or quota exhaustion. */
  rateLimitCooldownMs?: number;
  /** Optional in-memory cache TTL (in ms) for idempotent GET requests. */
  cacheTtlMs?: number;
  /** Optional cache/dedup key override. Defaults to `${method}:${url}`. */
  dedupeKey?: string;
  nowFn?: () => number;
  sleepFn?: (ms: number, signal?: AbortSignal) => Promise<void>;
  /** Fallback data returned gracefully if the request is rate-limited or unavailable. */
  fallbackData?: T;
}

export interface ResilientFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  fromCache: boolean;
  rateLimited: boolean;
  quotaExceeded: boolean;
  failureKind: ApiFailureKind | null;
  retryAfterMs: number | null;
  errorMessage: string | null;
}

interface CacheEntry {
  expiresAt: number;
  status: number;
  data: unknown;
}

const MAX_ALLOWED_RETRIES = 3;
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 15_000;

const inflightGetMap = new Map<string, Promise<ResilientFetchResult<unknown>>>();
const responseCache = new Map<string, CacheEntry>();
const cooldownMap = new Map<string, { until: number; quotaExceeded: boolean; message: string }>();

export function resetResilientFetchCaches(): void {
  inflightGetMap.clear();
  responseCache.clear();
  cooldownMap.clear();
}

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Aborted'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error('Aborted'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function parseBodySafely(response: Response): Promise<{
  json: Record<string, unknown> | null;
  rawText: string;
}> {
  const rawText = await response.text().catch(() => '');
  if (!rawText) return { json: null, rawText: '' };
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { json: parsed as Record<string, unknown>, rawText };
    }
    return { json: null, rawText };
  } catch {
    return { json: null, rawText };
  }
}

function resolvePayloadError(
  json: Record<string, unknown> | null,
  rawText: string,
): { code: string; message: string } {
  const code = typeof json?.code === 'string' ? json.code : '';
  const message =
    typeof json?.message === 'string'
      ? json.message
      : typeof json?.error === 'string'
        ? json.error
        : rawText.slice(0, 220);

  return {
    code: sanitizeApiErrorMessage(code),
    message: sanitizeApiErrorMessage(message),
  };
}

export async function fetchJsonWithFallback<T>(
  url: string,
  options: ResilientFetchOptions<T> = {},
): Promise<ResilientFetchResult<T>> {
  const method = options.method ?? 'GET';
  const fetchImpl = options.fetchImpl ?? fetch;
  const nowFn = options.nowFn ?? Date.now;
  const sleepFn = options.sleepFn ?? defaultSleep;
  const maxRetries = Math.min(
    MAX_ALLOWED_RETRIES,
    Math.max(0, options.maxRetries ?? (method === 'GET' ? 1 : 2)),
  );
  const baseDelayMs = options.baseDelayMs ?? 500;
  const maxDelayMs = options.maxDelayMs ?? 6_000;
  const rateLimitCooldownMs = options.rateLimitCooldownMs ?? DEFAULT_RATE_LIMIT_COOLDOWN_MS;
  const cacheTtlMs = Math.max(0, options.cacheTtlMs ?? (method === 'GET' ? 30_000 : 0));
  const key = options.dedupeKey ?? `${method}:${url}`;

  const now = nowFn();

  if (method === 'GET' && cacheTtlMs > 0) {
    const cached = responseCache.get(key);
    if (cached && cached.expiresAt > now) {
      return {
        ok: true,
        status: cached.status,
        data: cached.data as T,
        fromCache: true,
        rateLimited: false,
        quotaExceeded: false,
        failureKind: null,
        retryAfterMs: null,
        errorMessage: null,
      };
    }
  }

  const activeCooldown = cooldownMap.get(key);
  if (activeCooldown && activeCooldown.until > now) {
    const remainingMs = activeCooldown.until - now;
    return {
      ok: false,
      status: 429,
      data: options.fallbackData ?? null,
      fromCache: false,
      rateLimited: true,
      quotaExceeded: activeCooldown.quotaExceeded,
      failureKind: activeCooldown.quotaExceeded ? 'quota_exhausted' : 'rate_limit',
      retryAfterMs: remainingMs,
      errorMessage: activeCooldown.message,
    };
  }

  if (method === 'GET') {
    const existing = inflightGetMap.get(key);
    if (existing) {
      return existing as Promise<ResilientFetchResult<T>>;
    }
  }

  const execute = async (): Promise<ResilientFetchResult<T>> => {
    let lastStatus = 0;
    let lastData: T | null = options.fallbackData ?? null;
    let lastErrorMessage: string | null = null;
    let lastKind: ApiFailureKind | null = null;
    let lastRetryAfterMs: number | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      if (options.signal?.aborted) {
        return {
          ok: false,
          status: 0,
          data: options.fallbackData ?? null,
          fromCache: false,
          rateLimited: false,
          quotaExceeded: false,
          failureKind: null,
          retryAfterMs: null,
          errorMessage: 'Request cancelled.',
        };
      }

      try {
        const response = await fetchImpl(url, {
          method,
          headers: options.headers,
          body: options.body,
          signal: options.signal,
        });
        lastStatus = response.status;
        const { json, rawText } = await parseBodySafely(response);

        if (response.ok) {
          const parsedData = (json ?? (options.fallbackData ?? null)) as T | null;
          if (method === 'GET' && cacheTtlMs > 0 && parsedData !== null) {
            responseCache.set(key, {
              expiresAt: nowFn() + cacheTtlMs,
              status: response.status,
              data: parsedData,
            });
          }
          cooldownMap.delete(key);
          return {
            ok: true,
            status: response.status,
            data: parsedData,
            fromCache: false,
            rateLimited: false,
            quotaExceeded: false,
            failureKind: null,
            retryAfterMs: null,
            errorMessage: null,
          };
        }

        const { code, message } = resolvePayloadError(json, rawText);
        const classification = classifyApiFailure({
          status: response.status,
          errorCode: code,
          errorMessage: message,
        });
        const retryAfterMs = parseRetryAfterMs(
          response.headers.get('Retry-After'),
          nowFn(),
          maxDelayMs,
        );

        lastKind = classification;
        lastRetryAfterMs = retryAfterMs;
        lastData = (json as T | null) ?? options.fallbackData ?? null;
        lastErrorMessage =
          message ||
          (classification === 'quota_exhausted'
            ? 'API quota exceeded. Fallback mode active.'
            : classification === 'rate_limit'
              ? 'Rate limit reached. Please wait briefly before trying again.'
              : `Request failed with status ${response.status}.`);

        if (
          shouldRetryApiFailure({
            classification,
            attempt,
            maxRetries,
          })
        ) {
          const delay = computeBackoffDelayMs({
            attempt,
            baseDelayMs,
            maxDelayMs,
            retryAfterMs,
          });
          await sleepFn(delay, options.signal);
          continue;
        }

        if (classification === 'rate_limit' || classification === 'quota_exhausted') {
          const cooldownWindow = Math.max(rateLimitCooldownMs, retryAfterMs ?? 0);
          cooldownMap.set(key, {
            until: nowFn() + cooldownWindow,
            quotaExceeded: classification === 'quota_exhausted',
            message: lastErrorMessage,
          });
        }

        return {
          ok: false,
          status: lastStatus,
          data: lastData,
          fromCache: false,
          rateLimited: classification === 'rate_limit' || lastStatus === 429,
          quotaExceeded: classification === 'quota_exhausted',
          failureKind: classification,
          retryAfterMs: lastRetryAfterMs,
          errorMessage: lastErrorMessage,
        };
      } catch (err) {
        if (options.signal?.aborted) {
          return {
            ok: false,
            status: 0,
            data: options.fallbackData ?? null,
            fromCache: false,
            rateLimited: false,
            quotaExceeded: false,
            failureKind: null,
            retryAfterMs: null,
            errorMessage: 'Request cancelled.',
          };
        }

        const cleanMsg = sanitizeApiErrorMessage(err);
        const classification = classifyApiFailure({
          status: 0,
          errorMessage: cleanMsg,
        });
        lastKind = classification;
        lastErrorMessage = cleanMsg || 'Network request unavailable.';

        if (
          shouldRetryApiFailure({
            classification,
            attempt,
            maxRetries,
          })
        ) {
          const delay = computeBackoffDelayMs({
            attempt,
            baseDelayMs,
            maxDelayMs,
          });
          try {
            await sleepFn(delay, options.signal);
            continue;
          } catch {
            break;
          }
        }

        return {
          ok: false,
          status: 0,
          data: options.fallbackData ?? null,
          fromCache: false,
          rateLimited: false,
          quotaExceeded: false,
          failureKind: lastKind,
          retryAfterMs: null,
          errorMessage: lastErrorMessage,
        };
      }
    }

    return {
      ok: false,
      status: lastStatus,
      data: lastData,
      fromCache: false,
      rateLimited: lastKind === 'rate_limit' || lastStatus === 429,
      quotaExceeded: lastKind === 'quota_exhausted',
      failureKind: lastKind,
      retryAfterMs: lastRetryAfterMs,
      errorMessage: lastErrorMessage,
    };
  };

  const task = execute().finally(() => {
    if (method === 'GET') {
      inflightGetMap.delete(key);
    }
  });

  if (method === 'GET') {
    inflightGetMap.set(key, task as Promise<ResilientFetchResult<unknown>>);
  }

  return task;
}
