# Contributing to Saans

Thanks for contributing! Please keep changes focused, accessible, and compliant with [AGENTS.md](AGENTS.md).

## Local Development

```bash
npm install
npm run dev   # http://localhost:3000 (runs offline with AI_MODE=mock)
```

## Coding Standards

- **Strict TypeScript:** Zero `any`, zero `@ts-ignore`, zero `!` non-null assertions, and zero non-`const` `as` type casts.
- **Modular sizing:** Keep every TypeScript/TSX production file at or under **150 lines**, and every CSS module in `app/styles/` under **200 lines**.
- **Public documentation:** Add concise JSDoc comments (`/** ... */`) on every exported symbol.
- **Number-safe AI & model rules:** Keep all dose model assumptions in `lib/model/constants.ts`, show savings as `±25%` ranges, and preserve `"Education only. Not medical advice."`.
- **Server-only secrets:** Never import `lib/server/*` or `lib/ai/*` into Client Components; validate every API input/output with Zod (`z.strictObject()` where applicable).

## Required Checks Before Opening a PR

Run the full quality gate and end-to-end suite locally:

```bash
npm run check     # format:check, lint, typecheck, test:coverage (>= 90%), build
npm run test:e2e  # Playwright E2E, axe-core accessibility, and security-header checks
npm audit         # 0 known vulnerabilities across prod and dev dependencies
```

Do not include secrets, `.env.local`, generated reports (`playwright-report/`, `coverage/`), or temporary screenshots in commits.
