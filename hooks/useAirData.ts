"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import type { HouseholdType } from "@/lib/schemas/domain";
import { loadPrefs, savePrefs } from "@/lib/storage";

export interface LiveAqiInfo {
  readonly overallAqi: number;
  readonly pm25: number | null;
  readonly pm10: number | null;
  readonly no2: number | null;
  readonly o3: number | null;
  readonly source: "api-ninjas";
}

export interface GroundStationInfo {
  readonly value: number;
  readonly distanceKm: number;
  readonly name: string;
}

export interface WaqiInfo {
  readonly aqi: number;
  readonly stationName: string;
  readonly pm25Aqi: number | null;
  readonly pm10Aqi: number | null;
  readonly dominantPollutant: string | null;
  readonly updatedAt: string | null;
  readonly attributions: readonly { readonly name: string; readonly url: string }[];
  readonly source: "waqi";
}

export interface AirState {
  readonly pm24: readonly number[];
  readonly startHour: number;
  readonly source: "Sample" | "Live";
  readonly place: string;
  readonly loading: boolean;
  readonly statusMessage: string;
  readonly statusWarn: boolean;
  readonly groundStation?: GroundStationInfo;
  readonly liveAqi?: LiveAqiInfo;
  readonly waqi?: WaqiInfo;
}

function skyTargetForPm(pm24: readonly number[]): number {
  const avg = pm24.reduce((a, b) => a + b, 0) / (pm24.length || 1);
  if (avg >= 90) return 1;
  if (avg >= 45) return 0.6;
  if (avg >= 25) return 0.3;
  return 0;
}

export function useAirData(onSkyTarget: (k: number) => void) {
  const [cityInput, setCityInput] = useState<string>("Delhi");
  const [household, setHouseholdState] = useState<HouseholdType>("default");
  const didInitRef = useRef(false);
  const [air, setAir] = useState<AirState>({
    pm24: SAMPLE_PM24,
    startHour: 0,
    source: "Sample",
    place: "Sample city (not live)",
    loading: false,
    statusMessage: "Showing labelled sample data until you pick a city.",
    statusWarn: false,
  });

  const setHousehold = useCallback(
    (next: HouseholdType) => {
      setHouseholdState(next);
      savePrefs({
        ...(cityInput.trim().length >= 2 ? { city: cityInput.trim() } : {}),
        household: next,
      });
    },
    [cityInput]
  );

  const searchCity = useCallback(
    async (rawCity: string) => {
      const trimmed = rawCity.trim().slice(0, 60);
      if (trimmed.length < 2) {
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

      try {
        const res = await fetch(
          `/api/air?city=${encodeURIComponent(trimmed)}`,
          { method: "GET" }
        );
        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          const message =
            res.status === 404 || errBody.error === "CITY_NOT_FOUND"
              ? "We could not find that city. Check the spelling."
              : res.status === 429
                ? "Too many requests right now. Please wait a minute and try again."
                : res.status === 400
                  ? "Use letters, spaces, dots or hyphens for the city name."
                  : "Live data is not reachable right now. Showing labelled sample data instead.";

          setAir((prev) => ({
            ...prev,
            loading: false,
            statusMessage: message,
            statusWarn: true,
          }));
          return;
        }

        const data = (await res.json()) as {
          place: string;
          country: string;
          startHour: number;
          pm24: number[];
          groundStation?: GroundStationInfo;
          liveAqi?: LiveAqiInfo;
          waqi?: WaqiInfo;
        };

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
          liveAqi: data.liveAqi,
          waqi: data.waqi,
        });
      } catch {
        setAir((prev) => ({
          ...prev,
          loading: false,
          statusMessage:
            "Live data is not reachable right now. Showing labelled sample data instead.",
          statusWarn: true,
        }));
      }
    },
    [household, onSkyTarget]
  );

  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    queueMicrotask(() => {
      const prefs = loadPrefs();
      const initialCity = prefs.city ?? "Delhi";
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
