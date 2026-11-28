# ADR 0004: Bounded In-Memory Per-IP Rate Limiting

- **Status:** Accepted
- **Context:** Saans must run solely on free Hobby-tier hosting without credit cards, databases, Supabase, or external Redis services, while still protecting `GET /api/air` and `POST /api/explain` against abuse.
- **Decision:** `lib/server/rateLimit.ts` implements a sliding-window limiter keyed on verified platform/peer IP headers (`x-vercel-forwarded-for`, `x-real-ip`) validated via `node:net` `isIP()`, capped at 5,000 buckets with lazy 60-second expiration purges and LRU eviction.
- **Consequences:** Zero external cost or latency overhead and bounded heap usage, trading cross-instance persistence across serverless cold starts as an explicitly documented Hobby-tier boundary (`SECURITY.md`, `README.md`).
