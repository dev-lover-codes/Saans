"use client";

import { useEffect, useRef, useState } from "react";

const CLOCK_EASING = 0.045;
const CSS_DECIMALS = 3;
const REDUCED_MOTION_ELAPSED_SEC = 4;
const MS_PER_SECOND = 1000;

/** Frame snapshot delivered to shared clock subscribers. */
export interface ClockTick {
  readonly elapsedSec: number;
  readonly k: number;
  readonly reducedMotion: boolean;
}

/** Callback signature registered with `subscribe` on {@link useClock}. */
export type ClockSubscriber = (tick: ClockTick) => void;

/** Public controls and subscription handle returned by {@link useClock}. */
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
      root.style.setProperty("--k", currentRef.current.toFixed(CSS_DECIMALS));
      const snapTick: ClockTick = {
        elapsedSec: REDUCED_MOTION_ELAPSED_SEC,
        k: currentRef.current,
        reducedMotion: true,
      };
      subscribersRef.current.forEach((cb) => cb(snapTick));
      return;
    }

    const frame = (now: number) => {
      const target = targetRef.current;
      const next =
        currentRef.current + (target - currentRef.current) * CLOCK_EASING;
      currentRef.current = next;
      root.style.setProperty("--k", next.toFixed(CSS_DECIMALS));

      if (!document.hidden) {
        const tick: ClockTick = {
          elapsedSec: (now - t0) / MS_PER_SECOND,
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
