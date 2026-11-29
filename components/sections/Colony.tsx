"use client";

import { useRef } from "react";
import { useCountUp } from "@/hooks/useCountUp";

interface CounterSpec {
  readonly target: number;
  readonly suffix: string;
  readonly label: string;
}

const COUNTERS: readonly CounterSpec[] = [
  { target: 120, suffix: "", label: "families in a sample society" },
  {
    target: 30,
    suffix: "%",
    label: "goal: fewer peak-hour outdoor minutes",
  },
  { target: 4, suffix: "", label: "free swaps shown first" },
];
const COUNTER_TARGETS = COUNTERS.map((counter) => counter.target);

/** Community targets section with IntersectionObserver animated counters. */
export function Colony({ reducedMotion }: { readonly reducedMotion: boolean }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const displayedValues = useCountUp(
    sectionRef,
    COUNTER_TARGETS,
    reducedMotion
  );

  return (
    <section
      className="colony"
      ref={sectionRef}
      aria-labelledby="colony-heading"
    >
      <div className="wrap">
        <p className="eyebrow">06 · Together</p>
        <h2 id="colony-heading" className="reveal">
          A neighbourhood breathes as one.
        </h2>
        <p className="lede colony__lede reveal">
          Illustrative goals for a school or housing society using Saans. These
          are illustrative goals, not measured results.
        </p>

        <div className="cgrid">
          {COUNTERS.map((counter, index) => (
            <div key={counter.label} className="reveal">
              <div className="colony__number" data-testid="colony-number">
                {displayedValues[index] ?? 0}
                {counter.suffix}
              </div>
              <span>{counter.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
