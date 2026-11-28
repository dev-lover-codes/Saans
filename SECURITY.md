# Security Policy

## Supported Version

Only the latest `main` branch of Saans is supported with security updates.

## Scope

In scope:

- Next.js server routes (`app/api/air/route.ts`, `app/api/explain/route.ts`)
- Request CSP & response security headers (`proxy.ts`, `lib/security/csp.ts`, `next.config.ts`)
- Server guards, streamed body limits, env validation, and rate limiting (`lib/server/*`)
- Zod input/output validation (`lib/schemas/*`) and placeholder-safe AI handling (`lib/ai/*`)

Out of scope:

- Third-party upstream availability of Open-Meteo or OpenAQ
- Rate-limiter resets across serverless cold starts on Vercel Hobby tier

## Threat Model & Defenses

| Threat                                          | Defense in Saans                                                                                                                                                            | Verification                                                         |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| XSS / injected scripts or `<style>` tags        | Per-request nonce CSP in `proxy.ts` (`script-src 'self' 'nonce-...' 'strict-dynamic'`, production `style-src 'self' 'nonce-...'`, `style-src-attr 'unsafe-inline'`)         | `lib/security/__tests__/csp.test.ts`, `e2e/security-headers.spec.ts` |
| Cross-Site Request Forgery (CSRF) on POST       | `POST /api/explain` requires same-origin `Origin` (no `x-forwarded-host` trust), rejects non-`same-origin` `Sec-Fetch-Site`, requires `application/json`                    | `lib/server/__tests__/guard.test.ts`                                 |
| Oversized or chunked request DoS                | Streamed byte counter in `lib/server/body.ts` (`readJsonWithLimit`, 4096 bytes) aborts streams before full JSON buffering                                                   | `lib/server/__tests__/body.test.ts`                                  |
| IP spoofing & memory-exhaustion rate limit      | Extracts verified `x-vercel-forwarded-for` / `x-real-ip` via `node:net` `isIP()`, capped at 5,000 buckets with 60s expiry sweep (`lib/server/rateLimit.ts`)                 | `lib/server/__tests__/guard.test.ts`                                 |
| Secret leakage into client bundles              | `"server-only"` marker on `lib/server/*` and `lib/ai/*`; validated `lib/server/env.ts` without `NEXT_PUBLIC_` secrets                                                       | `next build` + `.next/static` grep check                             |
| LLM prompt injection / fabricated medical stats | XML-delimited passive city name, HTML tag stripping, digit rejection, and required placeholder verification (`lib/ai/placeholders.ts`) with deterministic template fallback | `lib/ai/__tests__/explain.test.ts`                                   |
| Clickjacking, MIME sniffing, cross-origin leaks | `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `COOP: same-origin`, `COEP: require-corp`, `CORP: same-origin`                        | `e2e/security-headers.spec.ts`                                       |

## Reporting a Vulnerability

Please report security issues privately through GitHub Security Advisories on `dev-lover-codes/Saans` rather than opening a public issue. Include steps to reproduce and impact; reports are reviewed as quickly as possible.
