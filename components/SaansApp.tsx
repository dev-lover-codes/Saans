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

const FogCanvas = dynamic(
  () => import("@/components/hero/FogCanvas").then((m) => m.FogCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="fog-canvas fog-canvas--fallback" aria-hidden="true" />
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
  const { hero, today, story, playbook, motion } = useSaansState();

  return (
    <>
      <a className="skip" href="#main">
        Skip to main content
      </a>

      <Nav />

      <main id="main">
        <Hero
          sky={hero.sky}
          form={hero.form}
          status={hero.status}
          fogSlot={<FogCanvas subscribe={motion.subscribe} />}
        />

        <TodaySection
          air={today.air}
          profile={today.profile}
          windowControl={today.windowControl}
          explain={today.explain}
        />

        <HowAccordion />

        <SwapStory swaps={story.swaps} reducedMotion={story.reducedMotion} />

        <Playbook
          swaps={playbook.swaps}
          place={playbook.place}
          householdLabel={playbook.householdLabel}
        />

        {benefitsSlot}

        <Colony reducedMotion={motion.reducedMotion} />

        <FinalCta
          subscribe={motion.subscribe}
          reducedMotion={motion.reducedMotion}
        />
      </main>

      {footerSlot}
    </>
  );
}
