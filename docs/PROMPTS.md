Development notes: the build was planned with AI-assisted prompts; all code was reviewed and tested.

# Saans — Build Prompt Steps

1. **A1 — Project Rules (`AGENTS.md`)**: Locked architecture, strict TypeScript, number-safe AI placeholders, Smog Sky design tokens, WCAG 2.2 AA accessibility, and security rules.
2. **B1 — Foundation**: Scaffolded Next.js App Router + Tailwind + TypeScript strict + Zod 4 + Vitest + Playwright + axe-core.
3. **B2 — Pure Breath Budget Engine (`lib/model/`)**: Implemented deterministic dose, baseline routines, independent swaps with ±25% ranges, and window finders with unit + property tests.
4. **B3 — Server Data Layer (`app/api/air`)**: Proxied and cached Open-Meteo Geocoding + Air Quality API with Zod validation, 24h gap interpolation, bounded sliding-window rate limiting, and optional OpenAQ ground-station check.
5. **B4 — Number-Safe AI (`lib/ai/`, `app/api/explain`)**: Implemented placeholder-based Gemini explanation with strict digit/HTML rejection, same-origin POST guard, and built-in template fallback.
6. **B5 & C1 — UI & Playbook**: Ported the Smog Sky design (`design/saans-design.html`) into modular React components (<150 lines each), single shared rAF clock, WebGL2 fog shader, self-hosted skyline image, accessible data table, and Home & Street Playbook.
7. **F1–F10 — Hardening & Polish**: Upgraded to Zod 4 with `.max()` caps, added per-request nonce CSP in `proxy.ts`, consolidated API route guards, added CodeQL + Dependabot + SHA-pinned CI, and surfaced location/household impact clarity.
