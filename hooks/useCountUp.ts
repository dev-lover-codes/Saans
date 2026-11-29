"use client";

import { useEffect, useState, type RefObject } from "react";

const COUNTER_DURATION_MS = 1400;
const COUNTER_EASE_POWER = 3;
const COUNTER_REVEAL_THRESHOLD = 0.15;

/** Animates integer targets from `0` using ease-out cubic once `sectionRef` is visible. */
export function useCountUp(
  sectionRef: RefObject<HTMLElement | null>,
  targets: readonly number[],
  reducedMotion: boolean
): readonly number[] {
  const [values, setValues] = useState<number[]>(() => targets.map(() => 0));

  useEffect(() => {
    if (reducedMotion) return;
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setValues([...targets]));
      return () => window.cancelAnimationFrame(id);
    }

    let rafId = 0;
    const animate = () => {
      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / COUNTER_DURATION_MS);
        const eased = 1 - Math.pow(1 - progress, COUNTER_EASE_POWER);
        setValues(targets.map((target) => Math.round(target * eased)));
        if (progress < 1) rafId = window.requestAnimationFrame(step);
      };
      rafId = window.requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        observer.disconnect();
        animate();
      },
      { threshold: COUNTER_REVEAL_THRESHOLD }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [sectionRef, targets, reducedMotion]);

  return reducedMotion ? targets : values;
}
