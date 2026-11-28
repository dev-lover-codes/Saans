import "server-only";
import { createRateLimiter } from "@/lib/server/rateLimit";

/** Per-IP rate limiter for `GET /api/air` (20 requests / minute). */
export const airRateLimiter = createRateLimiter({
  limit: 20,
  windowMs: 60_000,
});

/** Per-IP rate limiter for `POST /api/explain` (10 requests / minute). */
export const explainRateLimiter = createRateLimiter({
  limit: 10,
  windowMs: 60_000,
});
