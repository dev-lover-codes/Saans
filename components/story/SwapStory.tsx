"use client";

import { useEffect, useRef, useState } from "react";
import { CityLayer } from "@/components/hero/CityLayer";
import { formatRange } from "@/lib/model/swaps";
import type { SwapResult } from "@/lib/schemas/domain";

const SK_DECIMALS = 3;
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
      document.documentElement.style.setProperty("--sk", "1.000");
      return;
    }

    let rafId = 0;
    const update = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const total = track.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -rect.top / (total || 1)));
      setProgress(p);
      const sk = Math.min(1, Math.max(0, (p - 0.1) / 0.7));
      document.documentElement.style.setProperty(
        "--sk",
        sk.toFixed(SK_DECIMALS)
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
    (acc, s) => Math.max(acc, s.savedMicrograms),
    0
  );

  return (
    <section className="story" id="story" aria-labelledby="storyH">
      <div className="story-track" id="track" ref={trackRef}>
        <div className="story-stick">
          <div className="story-win" id="swin">
            <div className="sun" aria-hidden="true" />
            <div className="haze" aria-hidden="true" />
            <div className="haze b" aria-hidden="true" />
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
              <h2 id="storyH">
                Four small swaps. The biggest saves{" "}
                <span id="stSave">{formatRange(topSaved)}</span> µg a day.
              </h2>
            </div>

            <div className="story-cards" id="scards">
              {swaps.map((s, i) => {
                const visible =
                  reducedMotion ||
                  effectiveProgress > CARD_REVEAL_OFFSET + i * CARD_REVEAL_STEP;
                return (
                  <div
                    key={s.id}
                    className={`scard${visible ? " on" : ""}`}
                    data-i={i}
                  >
                    <h4>{s.title}</h4>
                    <div className="sv">
                      &minus;{s.low}–{s.high}
                    </div>
                    <div style={{ fontSize: "11px", opacity: 0.85 }}>
                      µg of PM2.5 breathed, per day (±25%)
                    </div>
                    <p>{s.description}</p>
                    {s.why && <p className="scard-why">{s.why}</p>}
                  </div>
                );
              })}
            </div>

            <div
              className="progress"
              id="prog"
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
