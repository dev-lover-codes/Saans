"use client";

import { useEffect } from "react";

const REVEAL_THRESHOLD = 0.15;

/** Reveals `.rv` elements immediately under reduced motion or via IntersectionObserver. */
export function useReveal(reducedMotion: boolean, selector = ".rv"): void {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll(selector));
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
      { threshold: REVEAL_THRESHOLD }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [reducedMotion, selector]);
}
