"use client";

import { useEffect, useRef } from "react";
import { loadPrefs } from "@/lib/client/storage";
import type { HouseholdType } from "@/lib/schemas/domain";

/** Triggers initial saved-preference hydration and live air lookup once on mount. */
export function useInitialCitySearch(
  defaultCity: string,
  onHydrate: (city: string, household: HouseholdType) => void
): void {
  const didInitRef = useRef(false);

  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    queueMicrotask(() => {
      const prefs = loadPrefs();
      onHydrate(prefs.city ?? defaultCity, prefs.household);
    });
  }, [defaultCity, onHydrate]);
}
