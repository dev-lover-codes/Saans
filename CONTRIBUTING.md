# Contributing to Saans

Thanks for contributing! Please keep changes focused, accessible, and compliant with [AGENTS.md](AGENTS.md).

## Local Development

```bash
npm install
npm run dev   # http://localhost:3000 (runs offline with AI_MODE=mock)
```

## Coding Standards

- **Strict TypeScript:** Zero `any`, zero `@ts-ignore`, zero `!` non-null assertions, and zero non-`const` `as` type casts.
- **Modular sizing & complexity:** Keep every TypeScript/TSX production file at or under **150 lines**, every CSS module in `app/styles/` under **200 lines**, every function at or under **50 lines** and **15 statements**, cognitive complexity at or under **10**, and nesting depth at or under **3**.
- **One component per file:** Never declare multiple React components inside one module (`react/no-multi-comp`).
- **Clear domain naming & CSS BEM:** Use descriptive names (`smogLevel`, `--story-clear-level`) and BEM selectors (`accordion__row--open`, `swap-card__title`). Avoid abbreviated single-letter loop variables or generic shorthand classes.
- **No static inline styles:** Keep styling in `app/styles/*.css`; pass dynamic runtime CSS custom properties exclusively through `cssVars()` (`lib/ui/cssVars.ts`) and root CSS variables through `setRootCssVariable()` / `useRootCssVariable()`.
- **Accessible queries in tests:** Prefer `getByRole`, `getByLabelText`, and `data-testid` over fragile CSS selectors or inline style inspections, and share helpers cleanly via `test/fixtures.ts`.
- **Public documentation:** Add concise JSDoc comments (`/** ... */`) on every exported symbol.
- **Number-safe AI & model rules:** Keep all dose model assumptions in `lib/model/constants.ts`, show savings as `±25%` ranges, and preserve `"Education only. Not medical advice."`.
- **Server-only secrets:** Never import `lib/server/*` or `lib/ai/*` into Client Components; validate every API input/output with Zod (`z.strictObject()` where applicable).

## Required Checks Before Opening a PR

Run the full quality gate and end-to-end suite locally:

```bash
npm run check     # format:check, quality (eslint --max-warnings 0 + jscpd < 1%), typecheck, test:coverage (>= 90%), build
npm run test:e2e  # Playwright E2E, axe-core accessibility, and security-header checks
npm audit         # 0 known vulnerabilities across prod and dev dependencies
```

Do not include secrets, `.env.local`, generated reports (`playwright-report/`, `coverage/`), or temporary screenshots in commits.
