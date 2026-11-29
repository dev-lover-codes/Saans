"use client";

import { useEffect, useState } from "react";

/** Triggers a clean CSS entrance transition whenever the watched series changes. */
export function useChartEntrance(pm24: readonly number[]): boolean {
  const [animateIn, setAnimateIn] = useState(false);

  useEffect(() => {
    let innerId = 0;
    const outerId = window.requestAnimationFrame(() => {
      setAnimateIn(false);
      innerId = window.requestAnimationFrame(() => setAnimateIn(true));
    });
    return () => {
      window.cancelAnimationFrame(outerId);
      window.cancelAnimationFrame(innerId);
    };
  }, [pm24]);

  return animateIn;
}
