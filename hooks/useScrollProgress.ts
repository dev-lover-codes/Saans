"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Tracks normalized vertical scroll progress (`0..1`) through `trackRef`.
 * Immediately returns `1` when `reducedMotion` is enabled.
 */
export function useScrollProgress(
  trackRef: RefObject<HTMLElement | null>,
  reducedMotion: boolean
): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;
    const update = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const total = track.offsetHeight - window.innerHeight;
      const ratio = Math.min(1, Math.max(0, -rect.top / (total || 1)));
      setProgress(ratio);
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
  }, [trackRef, reducedMotion]);

  return reducedMotion ? 1 : progress;
}
