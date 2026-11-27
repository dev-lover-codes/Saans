# Saans

Saans ("breath" in Hindi) is an urban air quality assistant built for winter smog days.
Type any city to turn the next 24 hours of PM2.5 into a plain-English daily **Breath Budget**.
Test four practical swaps one at a time and see honest `±25%` savings without invented AI numbers.

**Live demo:** Add the Vercel URL here after deploy

## Screenshots

- Hero & city search (Smog Sky WebGL2 fog + Clear/Smog preview): _add screenshot after deploy_
- Today 24h PM2.5 chart, accessible table & Window Oracle: _add screenshot after deploy_
- Sticky swap story & Home & street playbook: _add screenshot after deploy_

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
  Browser -->|"POST /api/explain"| ExplainRoute["Next.js /api/explain"]
  AirRoute -->|"Geocode + 48h PM2.5 (Zod + cache)"| OpenMeteo["Open-Meteo APIs"]
  AirRoute -->|"Optional (if OPENAQ_API_KEY set)"| OpenAQ["OpenAQ v3"]
  AirRoute -->|"Optional (if API_NINJAS_API_KEY set)"| ApiNinjas["API Ninjas /v1/airquality"]
  ExplainRoute -->|"Pure swap math + placeholders"| Model["lib/model/swaps.ts"]
  ExplainRoute -->|"AI_MODE=live + GEMINI_API_KEY"| Gemini["Google Gemini REST API"]
```

## Environment variables

| Name | Required | Where to get it / notes |
| --- | --- | --- |
| `AI_MODE` | No (defaults to `mock`) | Set to `mock` for template mode or `live` to call Gemini |
| `GEMINI_API_KEY` | Only if `AI_MODE=live` | Free key from Google AI Studio (server-only, never `NEXT_PUBLIC_`) |
| `GEMINI_MODEL` | No (defaults to `gemini-2.5-flash`) | Model name shown in Google AI Studio |
| `OPENAQ_API_KEY` | No (optional) | Optional OpenAQ v3 key for nearest ground-station PM2.5 check |
| `API_NINJAS_API_KEY` | No (optional) | Optional API Ninjas key for live current AQI snapshot (`lat`/`lon` free tier) |
| `NEXT_PUBLIC_SITE_URL` | No | Canonical site URL for metadata/sitemap (e.g. `http://localhost:3000`) |

Open-Meteo requires no API key.

## Run, test, and deploy

```bash
npm install
npm run dev          # http://localhost:3000 (works offline with AI_MODE=mock)
npm run lint         # ESLint + jsx-a11y + no-explicit-any
npm run typecheck    # tsc --noEmit (strict + noUncheckedIndexedAccess)
npm test             # Vitest unit + component tests
npm run test:e2e     # Playwright E2E + axe-core checks (build first: npm run build)
```

Deploy on Vercel (free Hobby tier, non-commercial):

1. Run `vercel link` and select this repository.
2. Add environment variables with `vercel env add` (only if using live Gemini / OpenAQ / API Ninjas).
3. Push to `main` or run `vercel --prod`.

## Model assumptions (`lib/model/constants.ts`)

| Constant | Value | Status |
| --- | --- | --- |
| `RATE_REST` | `0.5 m³/h` | ⚠️ UNVERIFIED — check against a trusted source before final submit |
| `RATE_WALK` | `1.0 m³/h` | ⚠️ UNVERIFIED — check against a trusted source before final submit |
| `RATIO_OPEN` | `0.9` | ⚠️ UNVERIFIED — indoor/outdoor PM2.5 infiltration factor |
| `RATIO_CLOSED` | `0.6` | ⚠️ UNVERIFIED — closed windows infiltration factor |
| `RATIO_PURIFIER` | `0.3` | ⚠️ UNVERIFIED — indoor air cleaner factor |
| `MASK_LEAK` | `0.2` | ⚠️ UNVERIFIED — fitted N95-type mask penetration |
| `RANGE` | `±25%` | ⚠️ UNVERIFIED — uncertainty band shown on every saving |

## Limits and honesty

- **Education only. Not medical advice.** Every saving is shown as a `±25%` range, never a single exact guarantee.
- **Rate limiting:** The sliding-window IP limiter in `lib/api/rateLimit.ts` runs in memory and resets on serverless cold starts (fine for Hobby tier), paired with User-Agent and 4 KB body guards.
- **Third-party skyline image:** Hosted externally (`images.higgs.ai`, ⚠️ UNVERIFIED host availability); if it ever fails to load, the sky gradient and WebGL2 fog render cleanly without it.

## Accessibility & security

- WCAG 2.2 AA target: skip link, semantic landmarks, single `h1`, real `<button>` elements, `aria-pressed`, `aria-expanded` + `aria-controls`, `aria-live="polite"`, chart text alternative + `<details>` data table, 44px+ touch targets, and `prefers-reduced-motion` support.
- Security headers in `next.config.ts`: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`, `Strict-Transport-Security`, and `poweredByHeader: false`.
- No database, no login, no secrets in client bundles, and city names are never logged alongside IP addresses.

## Credits

- [Weather data by Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)
- Optional ground/current readings via OpenAQ and API Ninjas Air Quality

## What I would do next

- Add multi-day outlook comparison and printable fridge sheet (`@media print`).
- Replace the in-memory rate limiter with a shared store if traffic grows beyond Hobby tier.
- Verify physiological breathing rates and infiltration ratios against peer-reviewed literature and remove `⚠️ UNVERIFIED` tags once confirmed.
