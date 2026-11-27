# SAANS — Project rules (read before every task)

## Product
Saans ("breath" in Hindi) is a web app for Challenge 6: "Urban Air Quality Assistant". It helps families and communities handle severe winter smog. The user types a city. Saans reads the hourly PM2.5 forecast, builds a daily "Breath Budget" (how many micrograms of PM2.5 a person breathes in a day), then tests small swaps one at a time (shift the walk to a cleaner hour, close windows at the peak, run a purifier, wear a fitted mask) and shows how much each swap saves. An AI writes a short, kind explanation, but NEVER makes up numbers.

## Hard rules
1. TypeScript strict. No `any`. No `// @ts-ignore`. No unused code, no dead files, no TODO or placeholder text.
2. NO Supabase, NO database, NO login. User settings live in localStorage only (non-sensitive: city name, household type).
3. Secrets are read only on the server from process.env. Never use NEXT_PUBLIC_ for a secret. Never log secrets. `.env.local` is git-ignored; `.env.example` has names only.
4. Every external call goes through our own server route in `app/api/*`. The browser never calls Gemini or OpenAQ directly. (Browser calls to Open-Meteo are not allowed either; the server proxies and caches them.)
5. Every API input is validated with Zod. Every external response is validated with Zod before use. Reject unknown fields. Limit string length. City names: 2–60 chars.
6. Number-safe AI: the AI prompt contains placeholders like {{SAVE_WALK}}. The server computes all numbers in pure functions and fills the placeholders AFTER the AI answers. If the AI answer is missing a required placeholder, or contains any digit that is not a placeholder, throw it away and use the built-in template text.
7. `AI_MODE=mock` must work with no key at all and must be the default in development and tests.
8. All constants for the dose model live in ONE file `lib/model/constants.ts`, each with a comment and a "⚠️ UNVERIFIED" tag. The footer of the site lists them.
9. Every saving is shown as a range (±25%), never as one exact number. Always show the disclaimer: "Education only. Not medical advice."
10. Show the Open-Meteo credit link "Weather data by Open-Meteo.com" (https://open-meteo.com/) in the footer.
11. Only free services that need NO credit card. If something wants a card, stop and tell me.
12. Make ONLY the changes I ask for in each prompt. Do not refactor unrelated files.
13. Ask me before running any command that deletes files, force-pushes, or changes git history.

## Design ("Smog Sky" — must match design/saans-design.html)
- Tokens: paper #f4efe6, paper2 #ebe4d6, ink #1d1a16, rust #9a4417 (text on paper), rust-soft #c8662a (buttons on dark), dark glass rgba(22,18,14,.62).
- Fonts: Georgia/serif headings, system-ui body. No external font downloads.
- One clock: a single requestAnimationFrame loop drives the fog and a CSS variable `--k` (0 = clear, 1 = heavy smog).
- Fog: WebGL2 fragment shader (low-res, pauses when off-screen or tab hidden) with a CSS gradient fallback if WebGL fails.
- Pieces: hero with char-by-char heading, glass dock with Clear/Smog toggle and city form; floating glass nav with one shared morphing dropdown; dark "Today" chart card with staggered growing bars; "Window Oracle" card; hover/click accordion with giant numbers; sticky scroll story with 4 swap cards; 3 dark benefit cards with blurred blobs; counters; CTA with falling motes; footer with ring logo, assumptions and credits.
- Text over fog must sit inside dark glass so contrast stays at least 4.5:1.

## Accessibility (WCAG 2.2 AA target)
Skip link, landmarks (header/nav/main/footer), one h1, logical headings, visible focus ring, all buttons are real <button>, toggles use aria-pressed, accordions use aria-expanded + aria-controls, status messages in an aria-live="polite" region, the chart has a text alternative AND a data table, full keyboard use, 44px minimum touch targets, `prefers-reduced-motion` turns off fog movement, bar growth, counters and sticky animations (show final state at once).

## Performance and security
- Fog canvas renders at half resolution, max 1.5 DPR, and stops when not visible.
- No heavy video. No big images. Next.js `next/font` is NOT needed (system fonts).
- Security headers in next.config.ts: Content-Security-Policy (default-src 'self'; connect-src 'self'; img-src 'self' data: https://images.higgs.ai; style-src 'self' 'unsafe-inline'; script-src 'self' plus nonce or hash as needed), X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy (camera=(), microphone=(), geolocation=()), X-Frame-Options DENY, Strict-Transport-Security.
- Rate limit each API route (in-memory per IP, fine for Hobby) and cache upstream responses (Next fetch revalidate 900s for air data, 86400s for geocoding).
- Do not store or log city names with IPs.

## Testing
Vitest for pure logic (dose engine, swaps, window finder, placeholder filler, Zod schemas, rate limiter). React Testing Library for key components. Playwright for 3 flows (search a city, toggle smog, keyboard-only accordion). axe-core check in Playwright. Coverage target: 90% of `lib/`. CI (GitHub Actions) runs: lint, typecheck, test, build.

## Commands
npm run dev | build | lint | typecheck | test | test:e2e
