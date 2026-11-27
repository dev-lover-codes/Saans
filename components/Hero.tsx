"use client";

import type { ReactNode } from "react";
import { CityLayer } from "@/components/CityLayer";
import { HOUSEHOLDS } from "@/lib/model/household";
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

const HEADING_WORDS = (() => {
  let idx = 0;
  return ["Breathe", "on", "a", "budget"].map((word) => ({
    word,
    chars: word.split("").map((ch) => ({ ch, index: idx++ })),
  }));
})();

/**
 * Full-bleed Smog Sky hero with char-by-char heading, Clear/Smog toggle,
 * city input + household selector, and aria-live status.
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
  const isClear = targetK < 0.5;

  return (
    <section className="hero" id="top" aria-labelledby="h1">
      {fogSlot}
      <CityLayer />
      <div className="blueprint" aria-hidden="true">
        <i className="v1" />
        <i className="v2" />
        <i className="h1" />
      </div>

      <div className="wrap hero-body">
        <div className="hero-grid">
          <div>
            <p className="eyebrow">Urban air quality assistant</p>
            <h1 id="h1" aria-label="Breathe on a budget">
              <span aria-hidden="true">
                {HEADING_WORDS.map(({ word, chars }, wi) => (
                  <span key={word}>
                    <span
                      style={{ whiteSpace: "nowrap", display: "inline-block" }}
                    >
                      {chars.map(({ ch, index }) => {
                        const delay = reducedMotion ? 0 : index * 30 + 200;
                        return (
                          <span
                            key={index}
                            className="ch"
                            style={{ animationDelay: `${delay}ms` }}
                          >
                            {ch}
                          </span>
                        );
                      })}
                    </span>
                    {wi < HEADING_WORDS.length - 1 ? " " : null}
                  </span>
                ))}
              </span>
            </h1>

            <div className="dock fadein2" id="top-form">
              <p className="cap">
                Saans reads your city&apos;s air forecast and turns it into a
                daily <strong>Breath Budget</strong> — then shows what each
                small choice really saves.
              </p>

              <div className="toggle" role="group" aria-label="Preview the sky">
                <button
                  type="button"
                  id="tClear"
                  aria-pressed={isClear}
                  onClick={() => onSkyChange(0)}
                >
                  Clear day
                </button>
                <button
                  type="button"
                  id="tSmog"
                  aria-pressed={!isClear}
                  onClick={() => onSkyChange(1)}
                >
                  Smog day
                </button>
              </div>

              <form
                className="cityform"
                id="cityForm"
                autoComplete="off"
                onSubmit={(e) => {
                  e.preventDefault();
                  onSearch(cityInput);
                }}
              >
                <div className="cityfield">
                  <label htmlFor="city">City name</label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    placeholder="Type your city, e.g. Delhi"
                    maxLength={60}
                    required
                    value={cityInput}
                    onChange={(e) => onCityChange(e.target.value)}
                  />
                </div>

                <div className="hhfield">
                  <label htmlFor="household">Household</label>
                  <select
                    id="household"
                    name="household"
                    value={household}
                    onChange={(e) =>
                      onHouseholdChange(e.target.value as HouseholdType)
                    }
                  >
                    {Object.values(HOUSEHOLDS).map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  className="btn"
                  id="goBtn"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Checking…" : "Build my budget"}
                </button>
              </form>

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
