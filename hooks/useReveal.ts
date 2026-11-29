"use client";

import { useEffect } from "react";

const REVEAL_THRESHOLD = 0.15;

/** Reveals `.reveal` elements immediately under reduced motion or via IntersectionObserver. */
export function useReveal(reducedMotion: boolean, selector = ".reveal"): void {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll(selector));
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.classList.add("reveal--visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal--visible");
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
