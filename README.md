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
npm run dev          # http://localhost:3000 (works offline with AI_MODE=mock)
npm run format -- --check
npm run lint         # ESLint + jsx-a11y + no-explicit-any
npm run typecheck    # tsc --noEmit (strict + noUncheckedIndexedAccess)
npm test             # Vitest unit, hook, component, and API route tests
npm run test:e2e     # Playwright E2E + axe-core checks (build first: npm run build)
```

Deploy on Vercel (free Hobby tier, non-commercial):

1. Run `vercel link` and select this repository.
2. Add environment variables with `vercel env add` (only if using live Gemini or OpenAQ).
3. Push to `main` or run `vercel --prod`.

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

- **Nonce CSP:** Per-request cryptographic nonces generated in [proxy.ts](proxy.ts) with `'strict-dynamic'` and no `'unsafe-inline'` or `'unsafe-eval'` in production `script-src`, paired with COOP, CORP, HSTS, `X-Frame-Options: DENY`, and `nosniff`.
- **Same-origin POST & bounded rate limiting:** `POST /api/explain` requires same-origin `Origin`, `application/json`, a `<= 4 KB` body, and `Cache-Control: no-store`. IP extraction uses `x-vercel-forwarded-for` / `x-real-ip` validated with `node:net` `isIP()`, backed by a 5,000-key bounded Map with lazy 60s expiration purges.
- **Zod 4 strict validation:** Every input and upstream response uses `zod` (`>= 4.6.7`) with `z.strictObject()` and explicit `.max()` array/string bounds.
- **Zero client secrets & self-hosted assets:** All API keys stay server-side; the skyline artwork is self-hosted under `public/images/`.

## Testing

- **Vitest + React Testing Library:** 15 test files (72 tests) covering `lib/**`, `hooks/**`, `components/**`, and `app/api/**` — **96.48%** statements/lines, **94.73%** functions, **85.08%** branches (`lib/model` **99.39%** lines).
- **Playwright + `@axe-core/playwright`:** 8 end-to-end checks verifying live city search (mocked), sky toggle, Window Oracle chart updates, sticky scroll animation, keyboard-only navigation, `prefers-reduced-motion`, mobile viewport (`390×844`), zero CSP console errors, and zero serious/critical WCAG 2.2 AA violations.

## Limits and honesty

- **Education only. Not medical advice.** Every saving is shown as a `±25%` range, never a single exact guarantee.
- **Rate limiting:** The sliding-window IP limiter in `lib/api/rateLimit.ts` runs in memory and resets on serverless cold starts (fine for Hobby tier).

## Accessibility

- WCAG 2.2 AA target: skip link, semantic landmarks, single `h1`, real `<button>` elements, `aria-pressed`, `aria-expanded` + `aria-controls`, `aria-live="polite"`, chart text alternative + `<details>` data table, 44px+ touch targets, and `prefers-reduced-motion` support.

## Credits

- [Weather data by Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)
- Skyline artwork: AI-generated by the author (self-hosted in `public/images/city.webp`).
