"use client";

import { useEffect, useRef, useState } from "react";
import { CityLayer } from "@/components/hero/CityLayer";
import { formatRange } from "@/lib/model/swaps";
import type { SwapResult } from "@/lib/schemas/domain";

const CLEAR_LEVEL_DECIMALS = 3;
const CARD_REVEAL_OFFSET = 0.12;
const CARD_REVEAL_STEP = 0.18;
const PROGRESS_PCT_SCALE = 100;

interface SwapStoryProps {
  readonly swaps: readonly SwapResult[];
  readonly reducedMotion: boolean;
}

/**
 * Sticky scroll-story showing the sky clearing as each of the four independent
 * swaps appears with its ±25% microgram saving and plain-English direct impact.
 */
export function SwapStory({ swaps, reducedMotion }: SwapStoryProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const effectiveProgress = reducedMotion ? 1 : progress;

  useEffect(() => {
    if (reducedMotion) {
      document.documentElement.style.setProperty(
        "--story-clear-level",
        "1.000"
      );
      return;
    }

    let rafId = 0;
    const update = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const total = track.offsetHeight - window.innerHeight;
      const progressRatio = Math.min(1, Math.max(0, -rect.top / (total || 1)));
      setProgress(progressRatio);
      const clearLevel = Math.min(1, Math.max(0, (progressRatio - 0.1) / 0.7));
      document.documentElement.style.setProperty(
        "--story-clear-level",
        clearLevel.toFixed(CLEAR_LEVEL_DECIMALS)
      );
    };

    const onScroll = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reducedMotion]);

  const topSaved = swaps.reduce(
    (best, swap) => Math.max(best, swap.savedMicrograms),
    0
  );

  return (
    <section className="story" id="story" aria-labelledby="story-heading">
      <div
        className="story-track"
        data-testid="swap-story-track"
        ref={trackRef}
      >
        <div className="story-stick">
          <div className="story-win">
            <div className="sun" aria-hidden="true" />
            <div className="haze" aria-hidden="true" />
            <div className="haze haze--high" aria-hidden="true" />
            <svg
              className="birds"
              viewBox="0 0 400 40"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M40 20q8-10 16 0q8-10 16 0" />
              <path d="M150 10q6-8 12 0q6-8 12 0" />
              <path d="M290 24q7-9 14 0q7-9 14 0" />
            </svg>
            <CityLayer />

            <div className="story-title">
              <p className="eyebrow">03 · Small swaps</p>
              <h2 id="story-heading">
                Four small swaps. The biggest saves{" "}
                <span>{formatRange(topSaved)}</span> µg a day.
              </h2>
            </div>

            <div className="story-cards">
              {swaps.map((swap, index) => {
                const visible =
                  reducedMotion ||
                  effectiveProgress >
                    CARD_REVEAL_OFFSET + index * CARD_REVEAL_STEP;
                return (
                  <div
                    key={swap.id}
                    className={`swap-card${visible ? " swap-card--visible" : ""}`}
                    data-testid="swap-story-card"
                  >
                    <h3 className="swap-card__title">{swap.title}</h3>
                    <div className="swap-card__saving">
                      &minus;{swap.low}–{swap.high}
                    </div>
                    <div style={{ fontSize: "11px", opacity: 0.85 }}>
                      µg of PM2.5 breathed, per day (±25%)
                    </div>
                    <p>{swap.description}</p>
                    {swap.why && <p className="swap-card__why">{swap.why}</p>}
                  </div>
                );
              })}
            </div>

            <div
              className="progress"
              data-testid="swap-story-progress"
              style={{
                width: `${(effectiveProgress * PROGRESS_PCT_SCALE).toFixed(1)}%`,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
