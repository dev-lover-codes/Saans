/**
 * Simple in-memory sliding-window rate limiter keyed by IP.
 *
 * Note: State resets on serverless cold starts, which is acceptable for
 * Vercel Hobby tier. Requests are additionally checked for basic header/size
 * sanity via `checkRequestGuards`.
 */

export interface RateLimitOptions {
  readonly limit: number;
  readonly windowMs: number;
  readonly now?: () => number;
}

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
  reset(): void;
}

/** Creates an in-memory sliding-window rate limiter. */
export function createRateLimiter(options: RateLimitOptions): RateLimiter {
  const { limit, windowMs, now = () => Date.now() } = options;
  const buckets = new Map<string, number[]>();

  return {
    check(key: string): RateLimitResult {
      const current = now();
      const cutoff = current - windowMs;
      const existing = buckets.get(key) ?? [];
      const active = existing.filter((ts) => ts > cutoff);

      if (active.length >= limit) {
        const oldest = active[0] ?? current;
        const retryAfterMs = Math.max(1000, oldest + windowMs - current);
        buckets.set(key, active);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        };
      }

      active.push(current);
      buckets.set(key, active);
      return {
        allowed: true,
        remaining: Math.max(0, limit - active.length),
        retryAfterSeconds: 0,
      };
    },

    reset(): void {
      buckets.clear();
    },
  };
}

/** Extracts a best-effort client IP from standard proxy headers without logging it. */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

/**
 * Secondary guard against malformed/abusive requests:
 * rejects missing/oversized User-Agent or oversized Content-Length (> 4 KB).
 */
export function checkRequestGuards(
  request: Request,
  maxBodyBytes = 4096
): { ok: true } | { ok: false; status: 400 | 413; error: string } {
  const ua = request.headers.get("user-agent");
  if (!ua || ua.trim().length === 0 || ua.length > 512) {
    return { ok: false, status: 400, error: "INVALID_USER_AGENT" };
  }
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const bytes = Number.parseInt(contentLength, 10);
    if (!Number.isFinite(bytes) || bytes < 0 || bytes > maxBodyBytes) {
      return { ok: false, status: 413, error: "PAYLOAD_TOO_LARGE" };
    }
  }
  return { ok: true };
}
