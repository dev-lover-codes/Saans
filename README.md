# Saans

Saans ("breath" in Hindi) is an urban air quality assistant built for winter smog days.
Type any city to turn the next 24 hours of PM2.5 into a plain-English daily **Breath Budget**.
Test four practical swaps one at a time and see honest `±25%` savings without invented AI numbers.

**Live demo:** [https://saans-three.vercel.app](https://saans-three.vercel.app)

## How it works

Saans estimates inhaled PM2.5 in micrograms (`µg`) hour by hour:

```text
hourly dose (µg) = PM2.5 (µg/m³) × breathing rate (m³/h) × hours × indoor/mask share
```

- Walking breathes roughly twice as fast as resting (`RATE_WALK` vs `RATE_REST`).
- Each swap (**Shift the walk**, **Close up at the peak**, **Run a purifier**, **Fitted mask outside**) is compared against your baseline routine on its own so savings are never double counted.
- An AI summary writes a family-friendly explanation using placeholder tokens (`{{SAVE_WALK}}`, etc.) filled by the server after validating that the AI invented zero digits.

## Architecture

```mermaid
flowchart LR
  Browser["Browser (Next.js UI + localStorage)"] -->|"GET /api/air?city=..."| AirRoute["Next.js /api/air"]
  Browser -->|"POST /api/explain (same-origin)"| ExplainRoute["Next.js /api/explain"]
  AirRoute -->|"Geocode + 48h PM2.5 (Zod 4 + cache)"| OpenMeteo["Open-Meteo APIs"]
  AirRoute -->|"Optional (if OPENAQ_API_KEY set)"| OpenAQ["OpenAQ v3"]
  ExplainRoute -->|"Pure swap math + placeholders"| Model["lib/model/swaps.ts"]
  ExplainRoute -->|"AI_MODE=live + GEMINI_API_KEY"| Gemini["Google Gemini REST API"]
```

## Project structure

- `app/` — Next.js App Router entry (`page.tsx`, `layout.tsx`), metadata routes, and API routes (`app/api/air/route.ts`, `app/api/explain/route.ts`)
- `app/styles/` — Modular stylesheets (`tokens.css`, `nav.css`, `hero-*.css`, `today-*.css`, `accordion.css`, `story.css`, `sections.css`, `footer-motion.css`), imported in cascade order by `app/globals.css`
- `components/` — Domain-organized React components (`layout/`, `hero/`, `today/`, `story/`, `sections/`) and top-level `SaansApp.tsx`
- `hooks/` — Single-responsibility React hooks (`useClock.ts`, `useAirData.ts`, `useExplain.ts`, `useReveal.ts`, `useSaansState.ts`, `usePrefersReducedMotion.ts`, `useScrollProgress.ts`, `useDisclosure.ts`, `useCountUp.ts`, `useMotes.ts`, `useFogRenderer.ts`, `useChartEntrance.ts`, `useInitialCitySearch.ts`, `useRootCssVariable.ts`)
- `lib/model/` — Pure dose math, swap calculator, chart scaling, window finder, constants, limits, and sky mapping
- `lib/state/` — Pure client reducer (`airReducer.ts`)
- `lib/shared/` — Runtime-agnostic typed errors (`errors.ts`) and timeout `fetch` helpers (`fetchWithTimeout.ts`)
- `lib/ui/` — WebGL2 fog shader helpers (`fogShader.ts`), falling motes math (`motes.ts`), typed CSS custom property helper (`cssVars.ts`), and root CSS variable helper (`rootCss.ts`)
- `lib/ai/` — Server-only number-safe Gemini prompt builder, placeholder validator, and fallback template
- `lib/server/` — Server-only env validation (`env.ts`), request guards (`guard.ts`, `body.ts`), HTTP helpers (`http.ts`), limiters (`limiters.ts`, `rateLimit.ts`), and upstream clients (`openmeteo.ts`, `openaq.ts`, `airService.ts`, `window24.ts`)
- `lib/client/` — Browser API clients with Zod validation & timeouts (`airClient.ts`, `explainClient.ts`) and localStorage prefs (`storage.ts`)
- `lib/schemas/` — Strict Zod 4 schemas (`air.ts`, `apiError.ts`, `domain.ts`, `explain.ts`, `openaq.ts`, `openmeteo.ts`, `query.ts`)
- `lib/security/` & `proxy.ts` — Nonce-based CSP builder and request middleware
- `test/` & `e2e/` — Shared Vitest fixtures/render helpers and Playwright E2E + security-header specs
- `docs/adr/` — Architecture Decision Records (`0001`–`0004`)

## Environment variables

| Name                   | Required                            | Where to get it / notes                                                         |
| ---------------------- | ----------------------------------- | ------------------------------------------------------------------------------- |
| `AI_MODE`              | No (defaults to `mock`)             | Set to `mock` for template mode or `live` to call Gemini                        |
| `GEMINI_API_KEY`       | Only if `AI_MODE=live`              | Free key from Google AI Studio (server-only, never `NEXT_PUBLIC_`)              |
| `GEMINI_MODEL`         | No (defaults to `gemini-2.5-flash`) | Model name shown in Google AI Studio                                            |
| `OPENAQ_API_KEY`       | No (optional)                       | Optional OpenAQ v3 key for nearest ground-station PM2.5 check                   |
| `NEXT_PUBLIC_SITE_URL` | No                                  | Canonical site URL for metadata/sitemap (e.g. `https://saans-three.vercel.app`) |

Open-Meteo requires no API key.

## Run, test, and deploy

```bash
npm install
npm run dev            # http://localhost:3000 (works offline with AI_MODE=mock)
npm run check          # format:check + quality + typecheck + test:coverage + build
npm run quality        # eslint --max-warnings 0 + jscpd duplication gate (< 1%)
npm run dup            # jscpd copy-paste detector across production modules
npm run format:check   # Prettier check across the repo
npm run lint           # ESLint (type-checked + jsx-a11y + SonarJS + complexity/size caps)
npm run typecheck      # tsc --noEmit (strict + noUncheckedIndexedAccess)
npm run test:coverage  # Vitest + v8 coverage (90% threshold on lines/branches/funcs/stmts)
npm run test:e2e       # Playwright E2E + axe-core + security header checks (build first)
```

Deploy on Vercel (free Hobby tier, non-commercial):

1. Run `vercel link` and select this repository.
2. Add environment variables with `vercel env add` (only if using live Gemini or OpenAQ).
3. Push to `main` or run `vercel --prod`.

## Quality gates

CI (`.github/workflows/ci.yml`) runs every check on push and pull request:

- Formatting (`npm run format:check`) and strict quality gates (`npm run quality`: ESLint with `--max-warnings 0`, SonarJS rules, complexity/length/statement caps, and `jscpd` `< 1%` duplication)
- TypeScript compiler check (`npm run typecheck`)
- Unit/component coverage suite (`npm run test:coverage`) enforcing 90% minimum across statements, branches, functions, and lines
- Production Next.js build (`npm run build`) and full dependency vulnerability audit (`npm audit --audit-level=moderate`)

## Model assumptions (`lib/model/constants.ts`)

| Constant         | Value      | Status                                                             |
| ---------------- | ---------- | ------------------------------------------------------------------ |
| `RATE_REST`      | `0.5 m³/h` | ⚠️ UNVERIFIED — check against a trusted source before final submit |
| `RATE_WALK`      | `1.0 m³/h` | ⚠️ UNVERIFIED — check against a trusted source before final submit |
| `RATIO_OPEN`     | `0.9`      | ⚠️ UNVERIFIED — indoor/outdoor PM2.5 infiltration factor           |
| `RATIO_CLOSED`   | `0.6`      | ⚠️ UNVERIFIED — closed windows infiltration factor                 |
| `RATIO_PURIFIER` | `0.3`      | ⚠️ UNVERIFIED — indoor air cleaner factor                          |
| `MASK_LEAK`      | `0.2`      | ⚠️ UNVERIFIED — fitted N95-type mask penetration                   |
| `RANGE`          | `±25%`     | ⚠️ UNVERIFIED — uncertainty band shown on every saving             |

## Security

- **Nonce CSP & strict headers:** Per-request cryptographic nonces generated in `proxy.ts` (`script-src 'self' 'nonce-...' 'strict-dynamic'`, `style-src 'self' 'nonce-...'`, `style-src-attr 'unsafe-inline'`) paired with `COOP`, `COEP: require-corp`, `CORP: same-origin`, HSTS, `X-Frame-Options: DENY`, `X-Permitted-Cross-Domain-Policies: none`, `Permissions-Policy`, and `nosniff`. API JSON responses enforce `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`.
- **CSRF & streamed body defense:** `POST /api/explain` verifies same-origin `Origin` (ignoring untrusted `x-forwarded-host`), rejects cross-site `Sec-Fetch-Site`, requires `application/json`, enforces a streamed `4 KB` body cap (`lib/server/body.ts`) even without `Content-Length`, and sends `Cache-Control: no-store`.
- **Server-only isolation & Zod 4 validation:** Every secret read goes through Zod-validated `lib/server/env.ts`; all server/AI modules import `"server-only"`; inputs and upstream payloads use `z.strictObject()` and `.max()` bounds. Self-hosted assets only (`public/images/`).

## Testing

- **Vitest + React Testing Library:** 34 test files (106 tests) covering `lib/**`, `hooks/**`, `components/**`, and `app/api/**` — **98.60%** statements, **99.23%** lines, **98.89%** functions, **91.17%** branches (`lib/model` **98.50%** statements, **98.41%** lines).
- **Playwright + `@axe-core/playwright`:** 9 end-to-end checks verifying live city search (mocked), sky toggle, Window Oracle chart updates, sticky scroll animation, keyboard-only navigation, `prefers-reduced-motion`, mobile viewport (`390×844`), HTTP/CSP security headers (`e2e/security-headers.spec.ts`), zero CSP console errors, and zero serious/critical WCAG 2.2 AA violations.

## Limits and honesty

- **Education only. Not medical advice.** Every saving is shown as a `±25%` range, never a single exact guarantee.
- **Rate limiting:** The sliding-window IP limiter in `lib/server/rateLimit.ts` runs in memory (bounded at 5,000 keys) and resets on serverless cold starts (acceptable for Hobby tier).

## Accessibility

- WCAG 2.2 AA target: skip link, semantic landmarks, single `h1`, logical headings, visible focus ring, real `<button>` elements, `aria-pressed`, `aria-expanded` + `aria-controls`, `aria-live="polite"`, chart text alternative + `<details>` data table, 44px+ touch targets, and `prefers-reduced-motion` support.

## Credits

- [Weather data by Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)
- Skyline artwork: AI-generated by the author (self-hosted in `public/images/city.webp`).
