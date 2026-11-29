"use client";

import { useEffect, useRef, useState } from "react";

interface CounterSpec {
  readonly target: number;
  readonly suffix: string;
  readonly label: string;
}

const COUNTER_DURATION_MS = 1400;
const COUNTER_EASE_POWER = 3;
const COLONY_REVEAL_THRESHOLD = 0.15;

const COUNTERS: readonly CounterSpec[] = [
  { target: 120, suffix: "", label: "families in a sample society" },
  {
    target: 30,
    suffix: "%",
    label: "goal: fewer peak-hour outdoor minutes",
  },
  { target: 4, suffix: "", label: "free swaps shown first" },
];

/** Community targets section with IntersectionObserver animated counters. */
export function Colony({ reducedMotion }: { readonly reducedMotion: boolean }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [values, setValues] = useState<number[]>(() => COUNTERS.map(() => 0));
  const displayedValues = reducedMotion
    ? COUNTERS.map((counter) => counter.target)
    : values;

  useEffect(() => {
    if (reducedMotion) return;

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() =>
        setValues(COUNTERS.map((counter) => counter.target))
      );
      return () => window.cancelAnimationFrame(id);
    }

    let triggered = false;
    let rafId = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !triggered) {
          triggered = true;
          observer.disconnect();
          const start = performance.now();
          const step = (now: number) => {
            const progress = Math.min(1, (now - start) / COUNTER_DURATION_MS);
            const eased = 1 - Math.pow(1 - progress, COUNTER_EASE_POWER);
            setValues(
              COUNTERS.map((counter) => Math.round(counter.target * eased))
            );
            if (progress < 1) rafId = window.requestAnimationFrame(step);
          };
          rafId = window.requestAnimationFrame(step);
        }
      },
      { threshold: COLONY_REVEAL_THRESHOLD }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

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
        <p className="lede reveal" style={{ margin: "14px auto 0" }}>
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
