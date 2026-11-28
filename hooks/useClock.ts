"use client";

import { useEffect, useRef, useState } from "react";

export interface ClockTick {
  readonly elapsedSec: number;
  readonly k: number;
  readonly reducedMotion: boolean;
}

export type ClockSubscriber = (tick: ClockTick) => void;

export interface UseClockResult {
  readonly targetK: number;
  readonly setTargetK: (k: number) => void;
  readonly reducedMotion: boolean;
  readonly subscribe: (cb: ClockSubscriber) => () => void;
}

/**
 * Single shared requestAnimationFrame clock driving `--k` easing,
 * the WebGL2 fog canvas, and the CTA motes canvas.
 */
export function useClock(initialTarget = 1): UseClockResult {
  const [targetK, setTargetK] = useState<number>(initialTarget);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const targetRef = useRef<number>(initialTarget);
  const currentRef = useRef<number>(initialTarget);
  const subscribersRef = useRef<Set<ClockSubscriber>>(new Set());

  useEffect(() => {
    targetRef.current = targetK;
  }, [targetK]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMq = () => setReducedMotion(mq.matches);
    syncMq();
    mq.addEventListener("change", syncMq);
    return () => mq.removeEventListener("change", syncMq);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const t0 = performance.now();
    let rafId = 0;

    if (reducedMotion) {
      currentRef.current = targetRef.current;
      root.style.setProperty("--k", currentRef.current.toFixed(3));
      const snapTick: ClockTick = {
        elapsedSec: 4,
        k: currentRef.current,
        reducedMotion: true,
      };
      subscribersRef.current.forEach((cb) => cb(snapTick));
      return;
    }

    const frame = (now: number) => {
      const target = targetRef.current;
      const next = currentRef.current + (target - currentRef.current) * 0.045;
      currentRef.current = next;
      root.style.setProperty("--k", next.toFixed(3));

      if (!document.hidden) {
        const tick: ClockTick = {
          elapsedSec: (now - t0) / 1000,
          k: next,
          reducedMotion: false,
        };
        subscribersRef.current.forEach((cb) => cb(tick));
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, targetK]);

  const subscribe = (cb: ClockSubscriber): (() => void) => {
    subscribersRef.current.add(cb);
    return () => {
      subscribersRef.current.delete(cb);
    };
  };

  return {
    targetK,
    setTargetK,
    reducedMotion,
    subscribe,
  };
}
