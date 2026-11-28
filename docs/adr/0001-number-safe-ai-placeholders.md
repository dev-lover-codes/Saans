# ADR 0001: Number-Safe AI Placeholders and Deterministic Fallback

- **Status:** Accepted
- **Context:** Winter smog exposure guidance helps families make day-to-day choices, so fabricated statistics or medical claims from an LLM would create safety and trust risks.
- **Decision:** All microgram doses, cleanest outdoor windows, and swap savings are computed in pure deterministic TypeScript functions (`lib/model/`). When `AI_MODE=live`, Gemini (`lib/ai/gemini.ts`) is prompted to write plain-English prose using exact placeholder tokens (`{{SAVE_WALK}}`, `{{SAVE_CLOSE}}`, `{{SAVE_PURIFIER}}`, `{{SAVE_MASK}}`, `{{AVG_PM}}`, `{{BEST_WINDOW}}`). `lib/ai/placeholders.ts` strips any HTML and rejects any AI response missing a required token, containing unknown braces, or containing any digit outside placeholders, falling back seamlessly to `lib/ai/template.ts`.
- **Consequences:** Zero risk of LLM-hallucinated health or dosage numbers reaching the UI; offline/mock mode works identically without external keys.
