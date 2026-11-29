"use client";

import { useRef } from "react";
import { StoryBackdrop } from "@/components/story/StoryBackdrop";
import { StoryTitle } from "@/components/story/StoryTitle";
import { SwapCard } from "@/components/story/SwapCard";
import { useRootCssVariable } from "@/hooks/useRootCssVariable";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import type { SwapResult } from "@/lib/schemas/domain";
import { cssVars } from "@/lib/ui/cssVars";

const CLEAR_LEVEL_DECIMALS = 3;
const CARD_REVEAL_OFFSET = 0.12;
const CARD_REVEAL_STEP = 0.18;
const PROGRESS_PCT_SCALE = 100;

interface SwapStoryProps {
  readonly swaps: readonly SwapResult[];
  readonly reducedMotion: boolean;
}

/** Sticky scroll-story showing the sky clearing as four swaps appear with ±25% savings. */
export function SwapStory({ swaps, reducedMotion }: SwapStoryProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progress = useScrollProgress(trackRef, reducedMotion);
  const clearLevel = reducedMotion
    ? 1
    : Math.min(1, Math.max(0, (progress - 0.1) / 0.7));
  useRootCssVariable(
    "--story-clear-level",
    clearLevel.toFixed(CLEAR_LEVEL_DECIMALS)
  );
  const topSaved = swaps.reduce((b, s) => Math.max(b, s.savedMicrograms), 0);
  const progressPct = `${(progress * PROGRESS_PCT_SCALE).toFixed(1)}%`;

  return (
    <section className="story" id="story" aria-labelledby="story-heading">
      <div
        className="story-track"
        data-testid="swap-story-track"
        ref={trackRef}
      >
        <div className="story-stick">
          <div className="story-win">
            <StoryBackdrop />
            <StoryTitle topSaved={topSaved} />
            <div className="story-cards">
              {swaps.map((swap, idx) => (
                <SwapCard
                  key={swap.id}
                  swap={swap}
                  visible={
                    reducedMotion ||
                    progress > CARD_REVEAL_OFFSET + idx * CARD_REVEAL_STEP
                  }
                />
              ))}
            </div>
            <div
              className="progress"
              data-testid="swap-story-progress"
              style={cssVars({ "--story-progress": progressPct })}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
