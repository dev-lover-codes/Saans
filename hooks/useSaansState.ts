"use client";

import { useMemo, useState } from "react";
import type {
  HeroFormProps,
  HeroSkyProps,
  HeroStatusProps,
} from "@/components/hero/Hero";
import type {
  TodayExplainProps,
  TodayWindowProps,
} from "@/components/today/TodaySection";
import { useAirData, type UseAirDataResult } from "@/hooks/useAirData";
import { useClock, type ClockSubscriber } from "@/hooks/useClock";
import { useExplain, type UseExplainResult } from "@/hooks/useExplain";
import { useReveal } from "@/hooks/useReveal";
import {
  getHouseholdProfile,
  type HouseholdProfile,
} from "@/lib/model/household";
import { computeSwaps } from "@/lib/model/swaps";
import type { SwapResult } from "@/lib/schemas/domain";
import type { AirState } from "@/lib/state/airReducer";

const INITIAL_SMOG_LEVEL = 1;
const DEFAULT_WINDOW_HOURS = 2;

/** Section-grouped state consumed by {@link SaansApp}. */
export interface UseSaansStateResult {
  readonly hero: {
    readonly sky: HeroSkyProps;
    readonly form: HeroFormProps;
    readonly status: HeroStatusProps;
  };
  readonly today: {
    readonly air: AirState;
    readonly profile: HouseholdProfile;
    readonly windowControl: TodayWindowProps;
    readonly explain: TodayExplainProps;
  };
  readonly story: {
    readonly swaps: readonly SwapResult[];
    readonly reducedMotion: boolean;
  };
  readonly playbook: {
    readonly swaps: readonly SwapResult[];
    readonly place: string;
    readonly householdLabel: string;
  };
  readonly motion: {
    readonly reducedMotion: boolean;
    readonly subscribe: (cb: ClockSubscriber) => () => void;
  };
}

function buildHeroGroup(
  airData: UseAirDataResult,
  sky: HeroSkyProps
): UseSaansStateResult["hero"] {
  const { cityInput, setCityInput, household, setHousehold, air, searchCity } =
    airData;
  return {
    sky,
    form: {
      cityInput,
      onCityChange: setCityInput,
      household,
      onHouseholdChange: setHousehold,
      onSearch: (city) => void searchCity(city),
      loading: air.loading,
    },
    status: { message: air.statusMessage, warn: air.statusWarn },
  };
}

function buildTodayGroup(
  airData: UseAirDataResult,
  explainHook: UseExplainResult,
  windowControl: TodayWindowProps,
  profile: HouseholdProfile
): UseSaansStateResult["today"] {
  const { air, household } = airData;
  return {
    air,
    profile,
    windowControl,
    explain: {
      state: explainHook.explainState,
      onExplain: () =>
        void explainHook.requestExplanation({
          place: air.place,
          household,
          pm24: air.pm24,
          startHour: air.startHour,
        }),
    },
  };
}

/** Combines clock, air forecast, explanation state, and scroll reveals into grouped section props. */
export function useSaansState(): UseSaansStateResult {
  const { targetSmogLevel, setTargetSmogLevel, reducedMotion, subscribe } =
    useClock(INITIAL_SMOG_LEVEL);
  const airData = useAirData(setTargetSmogLevel);
  const explainHook = useExplain();
  const [windowLength, setWindowLength] = useState(DEFAULT_WINDOW_HOURS);

  useReveal(reducedMotion);

  const swaps = useMemo(
    () =>
      computeSwaps(airData.air.pm24, airData.household, airData.air.startHour)
        .swaps,
    [airData.air.pm24, airData.household, airData.air.startHour]
  );
  const profile = getHouseholdProfile(airData.household);

  return {
    hero: buildHeroGroup(airData, {
      smogLevel: targetSmogLevel,
      onSmogLevelChange: setTargetSmogLevel,
      reducedMotion,
    }),
    today: buildTodayGroup(
      airData,
      explainHook,
      { lengthHours: windowLength, onLengthHoursChange: setWindowLength },
      profile
    ),
    story: { swaps, reducedMotion },
    playbook: {
      swaps,
      place: airData.air.place,
      householdLabel: profile.label,
    },
    motion: { reducedMotion, subscribe },
  };
}
