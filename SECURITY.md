# Security Policy

## Supported Version

Only the latest `main` branch of Saans is supported with security updates.

## Scope

In scope:

- Next.js server routes (`app/api/air`, `app/api/explain`)
- Request CSP / security headers (`proxy.ts`, `next.config.ts`)
- Zod input/output validation (`lib/schemas/*`) and placeholder-safe AI handling (`lib/ai/*`)

Out of scope:

- Third-party upstream availability of Open-Meteo or OpenAQ
- Rate-limiter resets across serverless cold starts on Vercel Hobby tier

## Reporting a Vulnerability

Please report security issues privately through GitHub Security Advisories on `dev-lover-codes/Saans` rather than opening a public issue. Include steps to reproduce and impact; reports are reviewed as quickly as possible.
