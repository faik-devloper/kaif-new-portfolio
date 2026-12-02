export type ApiFailureKind =
  | 'rate_limit'
  | 'quota_exhausted'
  | 'transient'
  | 'client_error';

const SENSITIVE_TOKEN_PATTERNS: RegExp[] = [
  /AIza[0-9A-Za-z\-_]{20,}/g,
  /\bre_[0-9A-Za-z_]{16,}\b/g,
  /\bsk-[0-9A-Za-z\-_]{16,}\b/g,
  /\bBearer\s+[0-9A-Za-z\-._~+/]+=*/gi,
  /([?&](?:key|api_key|token|access_token)=)[^&\s]+/gi,
];

/**
 * Redacts API keys, bearer tokens, and key query parameters from log/UI strings.
 */
export function sanitizeApiErrorMessage(input: unknown): string {
  const raw =
    typeof input === 'string'
      ? input
      : input instanceof Error
        ? input.message
        : String(input ?? '');

  let sanitized = raw;
  for (let i = 0; i < SENSITIVE_TOKEN_PATTERNS.length; i += 1) {
    const pattern = SENSITIVE_TOKEN_PATTERNS[i];
    if (i === 4) {
      sanitized = sanitized.replace(pattern, '$1[REDACTED]');
    } else if (i === 3) {
      sanitized = sanitized.replace(pattern, 'Bearer [REDACTED]');
    } else {
      sanitized = sanitized.replace(pattern, '[REDACTED]');
    }
  }
  return sanitized.trim();
}

/**
 * Parses an HTTP Retry-After header value (seconds or HTTP-date) into clamped ms.
 */
export function parseRetryAfterMs(
  headerValue: string | null | undefined,
  nowMs = Date.now(),
  maxMs = 60_000,
): number | null {
  if (!headerValue) return null;
  const trimmed = headerValue.trim();
  if (!trimmed) return null;

  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    const seconds = Number(trimmed);
    if (!Number.isFinite(seconds) || seconds <= 0) return 0;
    return Math.min(maxMs, Math.round(seconds * 1000));
  }

  const parsedDate = Date.parse(trimmed);
  if (Number.isFinite(parsedDate)) {
    const delta = parsedDate - nowMs;
    if (delta <= 0) return 0;
    return Math.min(maxMs, Math.round(delta));
  }

  return null;
}

/**
 * Classifies HTTP/API failures so hard quota depletion falls back immediately
 * and only bounded transient or short rate-limit errors trigger backoff.
 */
export function classifyApiFailure(input: {
  status?: number;
  errorCode?: string;
  errorMessage?: string;
}): ApiFailureKind {
  const status = input.status ?? 0;
  const combined = `${input.errorCode ?? ''} ${input.errorMessage ?? ''}`.toLowerCase();

  if (
    combined.includes('quota') ||
    combined.includes('resource_exhausted') ||
    combined.includes('billing') ||
    combined.includes('insufficient_quota') ||
    combined.includes('daily limit')
  ) {
    return 'quota_exhausted';
  }

  if (
    status === 429 ||
    combined.includes('rate exceeded') ||
    combined.includes('rate_limited') ||
    combined.includes('too many requests')
  ) {
    return 'rate_limit';
  }

  if (status === 408 || status === 500 || status === 502 || status === 503 || status === 504 || status === 0) {
    return 'transient';
  }

  return 'client_error';
}

export function shouldRetryApiFailure(input: {
  classification: ApiFailureKind;
  attempt: number;
  maxRetries: number;
}): boolean {
  if (input.attempt >= input.maxRetries) return false;
  return input.classification === 'rate_limit' || input.classification === 'transient';
}

/**
 * Computes bounded exponential backoff with deterministic/optional jitter.
 */
export function computeBackoffDelayMs(input: {
  attempt: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  retryAfterMs?: number | null;
  jitterRatio?: number;
}): number {
  const baseDelayMs = Math.max(50, input.baseDelayMs ?? 500);
  const maxDelayMs = Math.max(baseDelayMs, input.maxDelayMs ?? 8_000);
  const attempt = Math.max(0, Math.floor(input.attempt));
  const expDelay = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);

  const rawJitter =
    typeof input.jitterRatio === 'number'
      ? Math.min(1, Math.max(0, input.jitterRatio))
      : 0.5;
  const jitterOffset = Math.round(expDelay * 0.25 * rawJitter);
  const candidate = Math.min(maxDelayMs, expDelay + jitterOffset);

  if (typeof input.retryAfterMs === 'number' && Number.isFinite(input.retryAfterMs) && input.retryAfterMs > 0) {
    return Math.min(maxDelayMs, Math.max(candidate, input.retryAfterMs));
  }

  return candidate;
}
