"use client";

import type { ExplainState } from "@/hooks/useExplain";

interface ExplainPanelProps {
  readonly state: ExplainState;
  readonly onExplain: () => void;
}

function chipLabel(state: ExplainState): string {
  if (!state.text) return "Plain-English summary";
  return state.usedAI
    ? "Written by AI, numbers by Saans"
    : "Built-in explanation";
}

/**
 * Interactive "Explain it simply" panel backed by /api/explain.
 * Shows whether the text came from Gemini (placeholders validated) or the built-in template.
 */
export function ExplainPanel({ state, onExplain }: ExplainPanelProps) {
  return (
    <div className="explain-box reveal">
      <div className="explain-head">
        <div>
          <span className="chip">{chipLabel(state)}</span>
        </div>
        <button
          type="button"
          className="button"
          onClick={onExplain}
          disabled={state.loading}
        >
          {state.loading ? "Writing summary…" : "Explain it simply"}
        </button>
      </div>

      <div aria-live="polite" role="status">
        {state.error && <p className="note">{state.error}</p>}
        {state.text ? (
          <p className="explain-text">{state.text}</p>
        ) : (
          <p className="note">
            Click &ldquo;Explain it simply&rdquo; for a short family summary of
            these numbers. All numbers come from the Breath Budget engine —
            never invented by AI.
          </p>
        )}
      </div>
    </div>
  );
}
