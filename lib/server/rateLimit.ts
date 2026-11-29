import "server-only";
import { isIP } from "node:net";

/** Options configuring {@link SlidingWindowRateLimiter}. */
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

/** Bounded in-memory sliding-window per-IP rate limiter. */
export class SlidingWindowRateLimiter implements RateLimiter {
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly maxKeys: number;
  private readonly now: () => number;
  private readonly buckets = new Map<string, number[]>();
  private lastPurge: number;

  constructor(options: RateLimitOptions) {
    this.limit = options.limit;
    this.windowMs = options.windowMs;
    this.maxKeys = options.maxKeys ?? DEFAULT_MAX_KEYS;
    this.now = options.now ?? (() => Date.now());
    this.lastPurge = this.now();
  }

  private purgeExpired(current: number): void {
    const cutoff = current - this.windowMs;
    for (const [ipKey, timestamps] of this.buckets) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) this.buckets.delete(ipKey);
      else this.buckets.set(ipKey, fresh);
    }
    this.lastPurge = current;
  }

  private evictOldestIfFull(key: string): void {
    if (this.buckets.has(key) || this.buckets.size < this.maxKeys) return;
    const oldestKey = this.buckets.keys().next().value;
    if (oldestKey !== undefined) this.buckets.delete(oldestKey);
  }

  check(key: string): RateLimitResult {
    const current = this.now();
    if (current - this.lastPurge >= PURGE_INTERVAL_MS) {
      this.purgeExpired(current);
    }

    const active = (this.buckets.get(key) ?? []).filter(
      (ts) => ts > current - this.windowMs
    );

    if (active.length >= this.limit) {
      const oldest = active[0] ?? current;
      const retryMs = Math.max(1000, oldest + this.windowMs - current);
      this.buckets.set(key, active);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryMs / 1000),
      };
    }

    this.evictOldestIfFull(key);
    active.push(current);
    this.buckets.delete(key);
    this.buckets.set(key, active);
    return {
      allowed: true,
      remaining: Math.max(0, this.limit - active.length),
      retryAfterSeconds: 0,
    };
  }

  size(): number {
    return this.buckets.size;
  }

  reset(): void {
    this.buckets.clear();
    this.lastPurge = this.now();
  }
}

/** Creates a bounded in-memory sliding-window rate limiter. */
export function createRateLimiter(options: RateLimitOptions): RateLimiter {
  return new SlidingWindowRateLimiter(options);
}

/** Extracts a validated client IP without trusting spoofable `x-forwarded-for`. */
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
