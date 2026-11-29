"use client";

import { useCallback, useReducer, useState } from "react";
import { useInitialCitySearch } from "@/hooks/useInitialCitySearch";
import { fetchCityAir } from "@/lib/client/airClient";
import { savePrefs } from "@/lib/client/storage";
import { MESSAGES } from "@/lib/content/messages";
import { CITY_NAME_MAX, CITY_NAME_MIN } from "@/lib/model/limits";
import { skyTargetForPm } from "@/lib/model/sky";
import type { HouseholdType } from "@/lib/schemas/domain";
import {
  airReducer,
  INITIAL_AIR_STATE,
  type AirState,
} from "@/lib/state/airReducer";

export type { AirState };

/** Public state and actions returned by {@link useAirData}. */
export interface UseAirDataResult {
  readonly cityInput: string;
  readonly setCityInput: (val: string) => void;
  readonly household: HouseholdType;
  readonly setHousehold: (next: HouseholdType) => void;
  readonly air: AirState;
  readonly searchCity: (rawCity: string) => Promise<void>;
}

const DEFAULT_CITY = "Delhi";

function persistHouseholdPrefs(cityInput: string, next: HouseholdType): void {
  const city = cityInput.trim();
  savePrefs({
    ...(city.length >= CITY_NAME_MIN ? { city } : {}),
    household: next,
  });
}

/** Manages city air forecast state, household routine preference, and `/api/air` calls. */
export function useAirData(
  onSmogLevelChange: (level: number) => void
): UseAirDataResult {
  const [cityInput, setCityInput] = useState<string>(DEFAULT_CITY);
  const [household, setHouseholdState] = useState<HouseholdType>("default");
  const [air, dispatch] = useReducer(airReducer, INITIAL_AIR_STATE);

  const setHousehold = useCallback(
    (next: HouseholdType) => {
      setHouseholdState(next);
      persistHouseholdPrefs(cityInput, next);
    },
    [cityInput]
  );

  const searchCity = useCallback(
    async (rawCity: string) => {
      const trimmed = rawCity.trim().slice(0, CITY_NAME_MAX);
      if (trimmed.length < CITY_NAME_MIN) {
        dispatch({ type: "SEARCH_ERROR", message: MESSAGES.cityTooShort });
        return;
      }
      dispatch({ type: "SEARCH_START", city: trimmed });
      const outcome = await fetchCityAir(trimmed);
      if (!outcome.ok) {
        dispatch({ type: "SEARCH_ERROR", message: outcome.message });
        return;
      }
      const { data } = outcome;
      const displayPlace = data.country
        ? `${data.place}, ${data.country}`
        : data.place;
      savePrefs({ city: data.place, household });
      onSmogLevelChange(skyTargetForPm(data.pm24));
      dispatch({ type: "SEARCH_SUCCESS", data, displayPlace });
    },
    [household, onSmogLevelChange]
  );

  const handleHydrate = useCallback(
    (initialCity: string, savedHousehold: HouseholdType) => {
      setHouseholdState(savedHousehold);
      setCityInput(initialCity);
      void searchCity(initialCity);
    },
    [searchCity]
  );
  useInitialCitySearch(DEFAULT_CITY, handleHydrate);

  return { cityInput, setCityInput, household, setHousehold, air, searchCity };
}
