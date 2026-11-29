"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { Hero } from "@/components/hero/Hero";
import { Nav } from "@/components/layout/Nav";
import { Colony } from "@/components/sections/Colony";
import { FinalCta } from "@/components/sections/FinalCta";
import { Playbook } from "@/components/sections/Playbook";
import { HowAccordion } from "@/components/story/HowAccordion";
import { SwapStory } from "@/components/story/SwapStory";
import { TodaySection } from "@/components/today/TodaySection";
import { useSaansState } from "@/hooks/useSaansState";
import { getHouseholdProfile } from "@/lib/model/household";

const FogCanvas = dynamic(
  () => import("@/components/hero/FogCanvas").then((m) => m.FogCanvas),
  {
    ssr: false,
    loading: () => (
      <div
        className="fog-canvas"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(120% 60% at 50% 100%, rgba(217,165,102,calc(.3 + var(--smog-level)*.5)), transparent 70%)",
        }}
      />
    ),
  }
);

interface SaansAppProps {
  readonly benefitsSlot: ReactNode;
  readonly footerSlot: ReactNode;
}

/**
 * Root interactive Saans client shell coordinating the single clock,
 * air forecast state, AI explanation panel, sticky scroll story, and sections.
 */
export function SaansApp({ benefitsSlot, footerSlot }: SaansAppProps) {
  const {
    targetSmogLevel,
    setTargetSmogLevel,
    reducedMotion,
    subscribe,
    cityInput,
    setCityInput,
    household,
    setHousehold,
    air,
    searchCity,
    explainState,
    requestExplanation,
    windowLength,
    setWindowLength,
    swaps,
  } = useSaansState();

  const profile = getHouseholdProfile(household);

  return (
    <>
      <a className="skip" href="#main">
        Skip to main content
      </a>

      <Nav />

      <main id="main">
        <Hero
          sky={{
            smogLevel: targetSmogLevel,
            onSmogLevelChange: setTargetSmogLevel,
            reducedMotion,
          }}
          form={{
            cityInput,
            onCityChange: setCityInput,
            household,
            onHouseholdChange: setHousehold,
            onSearch: (city) => {
              void searchCity(city);
            },
            loading: air.loading,
          }}
          status={{ message: air.statusMessage, warn: air.statusWarn }}
          fogSlot={<FogCanvas subscribe={subscribe} />}
        />

        <TodaySection
          air={air}
          profile={profile}
          windowControl={{
            lengthHours: windowLength,
            onLengthHoursChange: setWindowLength,
          }}
          explain={{
            state: explainState,
            onExplain: () => {
              void requestExplanation({
                place: air.place,
                household,
                pm24: air.pm24,
                startHour: air.startHour,
              });
            },
          }}
        />

        <HowAccordion />

        <SwapStory swaps={swaps} reducedMotion={reducedMotion} />

        <Playbook
          swaps={swaps}
          place={air.place}
          householdLabel={profile.label}
        />

        {benefitsSlot}

        <Colony reducedMotion={reducedMotion} />

        <FinalCta subscribe={subscribe} reducedMotion={reducedMotion} />
      </main>

      {footerSlot}
    </>
  );
}
