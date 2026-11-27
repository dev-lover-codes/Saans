# Saans — Build Prompt Steps

1. **A1 — Project Rules (`AGENTS.md`)**: Locked architecture, strict TypeScript, number-safe AI placeholders, Smog Sky design tokens, WCAG 2.2 AA accessibility, and security rules.
2. **A2 — Workspace Check**: Verified Node 22, npm 10, Vercel CLI, and archived `design/saans-design.html`.
3. **B1 — Foundation**: Scaffolded Next.js App Router + Tailwind + TypeScript strict + Zod + Vitest + Playwright + axe-core.
4. **B2 — Pure Breath Budget Engine (`lib/model/`)**: Implemented deterministic dose, baseline routines, independent swaps with ±25% ranges, and window finders with unit + property tests.
5. **B3 — Server Data Layer (`app/api/air`)**: Proxied and cached Open-Meteo Geocoding + Air Quality API with Zod validation, 24h gap interpolation, sliding-window rate limiting, and optional OpenAQ / API Ninjas enrichments.
6. **B4 — Number-Safe AI (`lib/ai/`, `app/api/explain`)**: Implemented placeholder-based Gemini explanation with strict digit/HTML rejection and built-in template fallback.
7. **B5 & C1 — UI & Playbook**: Ported the Smog Sky design (`design/saans-design.html`) to React components, single shared rAF clock, WebGL2 fog shader, accessible data table, and Home & Street Playbook.
8. **B6 — Hardening**: Added CSP and security headers in `next.config.ts`, `poweredByHeader: false`, `robots.ts`, `sitemap.ts`, `manifest.ts`, `icon.svg`, and `opengraph-image.tsx`.
9. **B7 — Tests & CI**: Added React Testing Library component tests, Playwright E2E + `@axe-core/playwright` scans, and `.github/workflows/ci.yml`.
10. **B8 — Docs**: Added `README.md`, `LICENSE`, and `docs/PROMPTS.md`.
