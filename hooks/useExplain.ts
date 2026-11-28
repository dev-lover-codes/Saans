"use client";

import { useCallback, useState } from "react";
import {
  fetchExplanation,
  type ExplainRequestParams,
} from "@/lib/client/explainClient";

/** UI state managed by {@link useExplain}. */
export interface ExplainState {
  readonly text: string | null;
  readonly usedAI: boolean;
  readonly loading: boolean;
  readonly error: string | null;
}

/** Public state and action returned by {@link useExplain}. */
export interface UseExplainResult {
  readonly explainState: ExplainState;
  readonly requestExplanation: (params: ExplainRequestParams) => Promise<void>;
}

/** Coordinates the plain-English summary request lifecycle via `fetchExplanation`. */
export function useExplain(): UseExplainResult {
  const [state, setState] = useState<ExplainState>({
    text: null,
    usedAI: false,
    loading: false,
    error: null,
  });

  const requestExplanation = useCallback(
    async (params: ExplainRequestParams) => {
      setState((prev) => ({ ...prev, loading: true, error: null }));

      const outcome = await fetchExplanation(params);
      if (!outcome.ok) {
        setState({
          text: null,
          usedAI: false,
          loading: false,
          error: outcome.message,
        });
        return;
      }

      setState({
        text: outcome.data.text,
        usedAI: outcome.data.usedAI,
        loading: false,
        error: null,
      });
    },
    []
  );

  return { explainState: state, requestExplanation };
}
