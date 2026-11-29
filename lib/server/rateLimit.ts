import "server-only";
import { isIP } from "node:net";

/**
 * In-memory sliding-window rate limiter keyed by IP.
 *
 * Bounded at `maxKeys` (default 5000) with lazy 60s expiration purges inside
 * `check()` so memory cannot grow unbounded. State resets on serverless cold
 * starts (acceptable for Hobby tier).
 */
export interface RateLimitOptions {
  readonly limit: number;
  readonly windowMs: number;
  readonly maxKeys?: number;
  readonly now?: () => number;
}

/** Decision returned by {@link RateLimiter.check}. */
export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

/** Bounded sliding-window per-IP rate limiter interface. */
export interface RateLimiter {
  check(key: string): RateLimitResult;
  size(): number;
  reset(): void;
}

const DEFAULT_MAX_KEYS = 5000;
const PURGE_INTERVAL_MS = 60_000;

/** Creates a bounded in-memory sliding-window rate limiter. */
export function createRateLimiter(options: RateLimitOptions): RateLimiter {
  const {
    limit,
    windowMs,
    maxKeys = DEFAULT_MAX_KEYS,
    now = () => Date.now(),
  } = options;
  const buckets = new Map<string, number[]>();
  let lastPurge = now();

  function purgeExpired(current: number): void {
    const cutoff = current - windowMs;
    for (const [ipKey, timestamps] of buckets) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        buckets.delete(ipKey);
      } else {
        buckets.set(ipKey, fresh);
      }
    }
    lastPurge = current;
  }

  return {
    check(key: string): RateLimitResult {
      const current = now();
      if (current - lastPurge >= PURGE_INTERVAL_MS) {
        purgeExpired(current);
      }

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

      if (!buckets.has(key) && buckets.size >= maxKeys) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) {
          buckets.delete(oldestKey);
        }
      }

      active.push(current);
      // Re-insert so insertion order tracks most recently active key
      buckets.delete(key);
      buckets.set(key, active);

      return {
        allowed: true,
        remaining: Math.max(0, limit - active.length),
        retryAfterSeconds: 0,
      };
    },

    size(): number {
      return buckets.size;
    },

    reset(): void {
      buckets.clear();
      lastPurge = now();
    },
  };
}

/**
 * Extracts a client IP without trusting spoofable client-supplied `x-forwarded-for`.
 *
 * Prefers `x-vercel-forwarded-for` (set by Vercel edge and stripped from client
 * requests), then falls back to `x-real-ip`. Any value that fails `node:net`
 * `isIP()` validation collapses to `"unknown"`.
 */
export function getClientIp(request: Request): string {
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  const candidate =
    vercelForwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "";

  if (!candidate || isIP(candidate) === 0) {
    return "unknown";
  }
  return candidate;
}
