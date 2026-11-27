"use client";

import { useCallback, useState } from "react";
import type { HouseholdType } from "@/lib/schemas/domain";

export interface ExplainState {
  readonly text: string | null;
  readonly usedAI: boolean;
  readonly loading: boolean;
  readonly error: string | null;
}

export function useExplain() {
  const [state, setState] = useState<ExplainState>({
    text: null,
    usedAI: false,
    loading: false,
    error: null,
  });

  const requestExplanation = useCallback(
    async (params: {
      place: string;
      household: HouseholdType;
      pm24: readonly number[];
      startHour: number;
    }) => {
      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        const res = await fetch("/api/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            place: params.place,
            household: params.household,
            pm24: [...params.pm24],
            startHour: params.startHour,
          }),
        });

        if (!res.ok) {
          setState({
            text: null,
            usedAI: false,
            loading: false,
            error:
              res.status === 429
                ? "Too many summary requests. Wait a moment and try again."
                : "Could not build the plain-English summary right now.",
          });
          return;
        }

        const data = (await res.json()) as { text: string; usedAI: boolean };
        setState({
          text: data.text,
          usedAI: data.usedAI,
          loading: false,
          error: null,
        });
      } catch {
        setState({
          text: null,
          usedAI: false,
          loading: false,
          error: "Could not reach the summary service right now.",
        });
      }
    },
    []
  );

  return { explainState: state, requestExplanation };
}
