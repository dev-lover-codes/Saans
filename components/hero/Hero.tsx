"use client";

import type { ReactNode } from "react";
import { CityForm } from "@/components/hero/CityForm";
import { CityLayer } from "@/components/hero/CityLayer";
import { HeroHeading } from "@/components/hero/HeroHeading";
import { SkyToggle } from "@/components/hero/SkyToggle";
import type { HouseholdType } from "@/lib/schemas/domain";

const CLEAR_SKY_THRESHOLD = 0.5;

/** Grouped sky shader & motion state props for {@link Hero}. */
export interface HeroSkyProps {
  readonly smogLevel: number;
  readonly onSmogLevelChange: (level: number) => void;
  readonly reducedMotion: boolean;
}

/** Grouped city search form props for {@link Hero}. */
export interface HeroFormProps {
  readonly cityInput: string;
  readonly onCityChange: (val: string) => void;
  readonly household: HouseholdType;
  readonly onHouseholdChange: (val: HouseholdType) => void;
  readonly onSearch: (city: string) => void;
  readonly loading: boolean;
}

/** Grouped polite status banner props for {@link Hero}. */
export interface HeroStatusProps {
  readonly message: string;
  readonly warn: boolean;
}

interface HeroProps {
  readonly sky: HeroSkyProps;
  readonly form: HeroFormProps;
  readonly status: HeroStatusProps;
  readonly fogSlot?: ReactNode;
}

/**
 * Full-bleed Smog Sky hero with char-by-char heading, Clear/Smog toggle,
 * city & household form, and aria-live status.
 */
export function Hero({ sky, form, status, fogSlot }: HeroProps) {
  return (
    <section className="hero" id="top" aria-labelledby="hero-heading">
      {fogSlot}
      <CityLayer priority />
      <div className="blueprint" aria-hidden="true">
        <i className="blueprint__line--left" />
        <i className="blueprint__line--right" />
        <i className="blueprint__line--top" />
      </div>

      <div className="wrap hero-body">
        <div className="hero-grid">
          <div>
            <p className="eyebrow">Urban air quality assistant</p>
            <HeroHeading reducedMotion={sky.reducedMotion} />

            <div className="dock fadein2" id="top-form">
              <p className="hero-dock__caption">
                Saans reads your city&apos;s air forecast and turns it into a
                daily <strong>Breath Budget</strong> — then shows what each
                small choice really saves.
              </p>

              <SkyToggle
                isClear={sky.smogLevel < CLEAR_SKY_THRESHOLD}
                onSmogLevelChange={sky.onSmogLevelChange}
              />

              <CityForm
                cityInput={form.cityInput}
                onCityChange={form.onCityChange}
                household={form.household}
                onHouseholdChange={form.onHouseholdChange}
                onSearch={form.onSearch}
                loading={form.loading}
              />

              <p
                className={`status${status.warn ? " warn" : ""}`}
                role="status"
                aria-live="polite"
              >
                {status.message}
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
