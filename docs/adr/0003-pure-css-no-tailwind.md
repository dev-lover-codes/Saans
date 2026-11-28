# ADR 0003: Modular Pure CSS Architecture ("Smog Sky") Without Tailwind

- **Status:** Accepted
- **Context:** The visual design uses bespoke glassmorphism, custom keyframe transitions, sticky scroll choreography driven by `--k` / `--sk`, and fixed system typography (`Georgia` + `system-ui`). Auditing build output showed zero utility classes coming from Tailwind CSS.
- **Decision:** Removed unused Tailwind dependencies and organized all styling into 11 focused, sub-200-line CSS stylesheets under `app/styles/*.css`, imported in strict cascade order by `app/globals.css`.
- **Consequences:** Smaller dependency tree (eliminating transitive build/audit bloat), transparent cascade rules, and pixel-identical preservation of the "Smog Sky" layout across viewports.
