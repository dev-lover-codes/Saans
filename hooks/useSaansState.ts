"use client";

import { useMemo, useState } from "react";
import { useAirData, type UseAirDataResult } from "@/hooks/useAirData";
import { useClock, type UseClockResult } from "@/hooks/useClock";
import { useExplain, type UseExplainResult } from "@/hooks/useExplain";
import { useReveal } from "@/hooks/useReveal";
import { computeSwaps } from "@/lib/model/swaps";
import type { SwapResult } from "@/lib/schemas/domain";

const INITIAL_SMOG_LEVEL = 1;
const DEFAULT_WINDOW_HOURS = 2;

/** Unified top-level state object consumed by `SaansApp`. */
export interface UseSaansStateResult
  extends UseClockResult, UseAirDataResult, UseExplainResult {
  readonly windowLength: number;
  readonly setWindowLength: (hours: number) => void;
  readonly swaps: readonly SwapResult[];
}

/** Combines clock, air forecast, explanation state, and scroll reveals for SaansApp. */
export function useSaansState(): UseSaansStateResult {
  const { targetSmogLevel, setTargetSmogLevel, reducedMotion, subscribe } =
    useClock(INITIAL_SMOG_LEVEL);
  const airData = useAirData(setTargetSmogLevel);
  const { explainState, requestExplanation } = useExplain();
  const [windowLength, setWindowLength] =
    useState<number>(DEFAULT_WINDOW_HOURS);

  const swaps = useMemo(
    () =>
      computeSwaps(airData.air.pm24, airData.household, airData.air.startHour)
        .swaps,
    [airData.air.pm24, airData.household, airData.air.startHour]
  );

  useReveal(reducedMotion);

  return {
    targetSmogLevel,
    setTargetSmogLevel,
    reducedMotion,
    subscribe,
    ...airData,
    explainState,
    requestExplanation,
    windowLength,
    setWindowLength,
    swaps,
  };
}
