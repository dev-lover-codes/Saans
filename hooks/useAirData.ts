"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCityAir } from "@/lib/client/airClient";
import { loadPrefs, savePrefs } from "@/lib/client/storage";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import { CITY_NAME_MAX, CITY_NAME_MIN } from "@/lib/model/limits";
import type { GroundStation } from "@/lib/schemas/air";
import type { HouseholdType } from "@/lib/schemas/domain";

export interface AirState {
  readonly pm24: readonly number[];
  readonly startHour: number;
  readonly source: "Sample" | "Live";
  readonly place: string;
  readonly loading: boolean;
  readonly statusMessage: string;
  readonly statusWarn: boolean;
  readonly groundStation?: GroundStation;
}

const DEFAULT_CITY = "Delhi";

function skyTargetForPm(pm24: readonly number[]): number {
  const avg = pm24.reduce((a, b) => a + b, 0) / (pm24.length || 1);
  if (avg >= 90) return 1;
  if (avg >= 45) return 0.6;
  if (avg >= 25) return 0.3;
  return 0;
}

/** Manages city air forecast state, household routine preference, and /api/air calls. */
export function useAirData(onSkyTarget: (k: number) => void) {
  const [cityInput, setCityInput] = useState<string>(DEFAULT_CITY);
  const [household, setHouseholdState] = useState<HouseholdType>("default");
  const didInitRef = useRef(false);
  const [air, setAir] = useState<AirState>({
    pm24: SAMPLE_PM24,
    startHour: 0,
    source: "Sample",
    place: "Sample city (not live)",
    loading: false,
    statusMessage: "Showing labelled sample data until live forecast loads.",
    statusWarn: false,
  });

  const setHousehold = useCallback(
    (next: HouseholdType) => {
      setHouseholdState(next);
      savePrefs({
        ...(cityInput.trim().length >= CITY_NAME_MIN
          ? { city: cityInput.trim() }
          : {}),
        household: next,
      });
    },
    [cityInput]
  );

  const searchCity = useCallback(
    async (rawCity: string) => {
      const trimmed = rawCity.trim().slice(0, CITY_NAME_MAX);
      if (trimmed.length < CITY_NAME_MIN) {
        setAir((prev) => ({
          ...prev,
          statusMessage: "Please type at least 2 letters for a city name.",
          statusWarn: true,
        }));
        return;
      }

      setAir((prev) => ({
        ...prev,
        loading: true,
        statusMessage: `Looking up ${trimmed}…`,
        statusWarn: false,
      }));

      const outcome = await fetchCityAir(trimmed);
      if (!outcome.ok) {
        setAir((prev) => ({
          ...prev,
          loading: false,
          statusMessage: outcome.message,
          statusWarn: true,
        }));
        return;
      }

      const { data } = outcome;
      const displayPlace = data.country
        ? `${data.place}, ${data.country}`
        : data.place;

      savePrefs({ city: data.place, household });
      onSkyTarget(skyTargetForPm(data.pm24));

      setAir({
        pm24: data.pm24,
        startHour: data.startHour,
        source: "Live",
        place: displayPlace,
        loading: false,
        statusMessage: `Live forecast for ${displayPlace}. Scroll down to see your budget.`,
        statusWarn: false,
        groundStation: data.groundStation,
      });
    },
    [household, onSkyTarget]
  );

  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    queueMicrotask(() => {
      const prefs = loadPrefs();
      const initialCity = prefs.city ?? DEFAULT_CITY;
      setHouseholdState(prefs.household);
      setCityInput(initialCity);
      void searchCity(initialCity);
    });
  }, [searchCity]);

  return {
    cityInput,
    setCityInput,
    household,
    setHousehold,
    air,
    searchCity,
  };
}
