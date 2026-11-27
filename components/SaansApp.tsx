"use client";

import dynamic from "next/dynamic";
import { useEffect, type ReactNode } from "react";
import { Colony } from "@/components/Colony";
import { ExplainPanel } from "@/components/ExplainPanel";
import { FinalCta } from "@/components/FinalCta";
import { Hero } from "@/components/Hero";
import { HowAccordion } from "@/components/HowAccordion";
import { Nav } from "@/components/Nav";
import { Playbook } from "@/components/Playbook";
import { TodayCard } from "@/components/TodayCard";
import { WindowOracle } from "@/components/WindowOracle";
import { useAirData } from "@/hooks/useAirData";
import { useClock } from "@/hooks/useClock";
import { useExplain } from "@/hooks/useExplain";
import { computeSwaps } from "@/lib/model/swaps";

const FogCanvas = dynamic(
  () => import("@/components/FogCanvas").then((m) => m.FogCanvas),
  {
    ssr: false,
    loading: () => (
      <div
        className="fog-canvas"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(120% 60% at 50% 100%, rgba(217,165,102,calc(.3 + var(--k)*.5)), transparent 70%)",
        }}
      />
    ),
  }
);

const SwapStory = dynamic(
  () => import("@/components/SwapStory").then((m) => m.SwapStory),
  {
    ssr: true,
    loading: () => (
      <section className="story" id="story" aria-labelledby="storyH">
        <div className="wrap" style={{ padding: "80px 24px" }}>
          <h2 id="storyH" style={{ color: "#f6efe4" }}>
            Four small swaps.
          </h2>
        </div>
      </section>
    ),
  }
);

interface SaansAppProps {
  readonly benefitsSlot: ReactNode;
  readonly footerSlot: ReactNode;
}

/** Client coordinator linking the single clock, live air forecast, and Breath Budget UI. */
export function SaansApp({ benefitsSlot, footerSlot }: SaansAppProps) {
  const { targetK, setTargetK, reducedMotion, subscribe } = useClock(1);
  const {
    cityInput,
    setCityInput,
    household,
    setHousehold,
    air,
    searchCity,
  } = useAirData(setTargetK);
  const { explainState, requestExplanation } = useExplain();

  const { swaps } = computeSwaps(air.pm24, household, air.startHour);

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

  return (
    <>
      <a className="skip" href="#main">
        Skip to main content
      </a>

      <Nav />

      <main id="main">
        <Hero
          targetK={targetK}
          onSkyChange={setTargetK}
          cityInput={cityInput}
          onCityChange={setCityInput}
          household={household}
          onHouseholdChange={setHousehold}
          onSearch={searchCity}
          loading={air.loading}
          statusMessage={air.statusMessage}
          statusWarn={air.statusWarn}
          reducedMotion={reducedMotion}
          fogSlot={<FogCanvas subscribe={subscribe} />}
        />

        <section className="today" id="today" aria-labelledby="todayH">
          <div className="wrap">
            <div className="head rv">
              <p className="eyebrow">01 · Today</p>
              <h2 id="todayH">
                The next 24 hours, in <em>your</em> city.
              </h2>
              <p className="lede">
                Each bar is one hour of PM2.5 (tiny dust that goes deep into
                lungs). The white outline marks your best window to go outside.
              </p>
            </div>

            <div className="grid2">
              <TodayCard
                pm24={air.pm24}
                startHour={air.startHour}
                source={air.source}
                place={air.place}
                groundStation={air.groundStation}
                liveAqi={air.liveAqi}
              />
              <WindowOracle pm24={air.pm24} startHour={air.startHour} />
            </div>

            <ExplainPanel
              state={explainState}
              onExplain={() =>
                requestExplanation({
                  place: air.place,
                  household,
                  pm24: air.pm24,
                  startHour: air.startHour,
                })
              }
            />
          </div>
        </section>

        <HowAccordion />

        <SwapStory swaps={swaps} reducedMotion={reducedMotion} />

        <Playbook swaps={swaps} />

        {benefitsSlot}

        <Colony reducedMotion={reducedMotion} />

        <FinalCta subscribe={subscribe} reducedMotion={reducedMotion} />
      </main>

      {footerSlot}
    </>
  );
}
