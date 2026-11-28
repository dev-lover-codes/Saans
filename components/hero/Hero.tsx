"use client";

import type { ReactNode } from "react";
import { CityForm } from "@/components/hero/CityForm";
import { CityLayer } from "@/components/hero/CityLayer";
import { HeroHeading } from "@/components/hero/HeroHeading";
import { SkyToggle } from "@/components/hero/SkyToggle";
import type { HouseholdType } from "@/lib/schemas/domain";

interface HeroProps {
  readonly targetK: number;
  readonly onSkyChange: (k: number) => void;
  readonly cityInput: string;
  readonly onCityChange: (val: string) => void;
  readonly household: HouseholdType;
  readonly onHouseholdChange: (val: HouseholdType) => void;
  readonly onSearch: (city: string) => void;
  readonly loading: boolean;
  readonly statusMessage: string;
  readonly statusWarn: boolean;
  readonly reducedMotion: boolean;
  readonly fogSlot?: ReactNode;
}

/**
 * Full-bleed Smog Sky hero with char-by-char heading, Clear/Smog toggle,
 * city & household form, and aria-live status.
 */
export function Hero({
  targetK,
  onSkyChange,
  cityInput,
  onCityChange,
  household,
  onHouseholdChange,
  onSearch,
  loading,
  statusMessage,
  statusWarn,
  reducedMotion,
  fogSlot,
}: HeroProps) {
  return (
    <section className="hero" id="top" aria-labelledby="h1">
      {fogSlot}
      <CityLayer priority />
      <div className="blueprint" aria-hidden="true">
        <i className="v1" />
        <i className="v2" />
        <i className="h1" />
      </div>

      <div className="wrap hero-body">
        <div className="hero-grid">
          <div>
            <p className="eyebrow">Urban air quality assistant</p>
            <HeroHeading reducedMotion={reducedMotion} />

            <div className="dock fadein2" id="top-form">
              <p className="cap">
                Saans reads your city&apos;s air forecast and turns it into a
                daily <strong>Breath Budget</strong> — then shows what each
                small choice really saves.
              </p>

              <SkyToggle isClear={targetK < 0.5} onSkyChange={onSkyChange} />

              <CityForm
                cityInput={cityInput}
                onCityChange={onCityChange}
                household={household}
                onHouseholdChange={onHouseholdChange}
                onSearch={onSearch}
                loading={loading}
              />

              <p
                className={`status${statusWarn ? " warn" : ""}`}
                id="status"
                role="status"
                aria-live="polite"
              >
                {statusMessage}
              </p>
            </div>
          </div>

          <p
            className="tag fadein"
            style={{ animationDelay: "1.4s" }}
            aria-hidden="true"
          >
            Read. Count. Swap.
          </p>
        </div>
      </div>
    </section>
  );
}
