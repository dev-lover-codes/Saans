"use client";

import { useEffect, useState } from "react";
import { useAirData } from "@/hooks/useAirData";
import { useClock } from "@/hooks/useClock";
import { useExplain } from "@/hooks/useExplain";
import { computeSwaps } from "@/lib/model/swaps";

const INITIAL_SKY_SMOG = 1;
const DEFAULT_WINDOW_HOURS = 2;

/** Combines clock, air forecast, explanation state, and scroll reveals for SaansApp. */
export function useSaansState() {
  const { targetK, setTargetK, reducedMotion, subscribe } =
    useClock(INITIAL_SKY_SMOG);
  const airData = useAirData(setTargetK);
  const { explainState, requestExplanation } = useExplain();
  const [windowLength, setWindowLength] =
    useState<number>(DEFAULT_WINDOW_HOURS);

  const { swaps } = computeSwaps(
    airData.air.pm24,
    airData.household,
    airData.air.startHour
  );

  useEffect(() => {
    const els = Array.from(document.querySelectorAll(".rv"));
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.classList.add("in"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [reducedMotion]);

  return {
    targetK,
    setTargetK,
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
