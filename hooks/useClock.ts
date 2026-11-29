"use client";

import { useEffect, useRef, useState } from "react";
import { setRootCssVariable } from "@/lib/ui/rootCss";

const CLOCK_EASING = 0.045;
const CSS_DECIMALS = 3;
const REDUCED_MOTION_ELAPSED_SEC = 4;
const MS_PER_SECOND = 1000;

/** Frame snapshot delivered to shared clock subscribers. */
export interface ClockTick {
  readonly elapsedSec: number;
  readonly smogLevel: number;
  readonly reducedMotion: boolean;
}

/** Callback signature registered with `subscribe` on {@link useClock}. */
export type ClockSubscriber = (tick: ClockTick) => void;

/** Public controls and subscription handle returned by {@link useClock}. */
export interface UseClockResult {
  readonly targetSmogLevel: number;
  readonly setTargetSmogLevel: (level: number) => void;
  readonly reducedMotion: boolean;
  readonly subscribe: (cb: ClockSubscriber) => () => void;
}

/**
 * Single shared requestAnimationFrame clock driving `--smog-level` easing,
 * the WebGL2 fog canvas, and the CTA motes canvas.
 */
export function useClock(initialSmogLevel = 1): UseClockResult {
  const [targetSmogLevel, setTargetSmogLevel] =
    useState<number>(initialSmogLevel);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const targetRef = useRef<number>(initialSmogLevel);
  const currentSmogRef = useRef<number>(initialSmogLevel);
  const subscribersRef = useRef<Set<ClockSubscriber>>(new Set());

  useEffect(() => {
    targetRef.current = targetSmogLevel;
  }, [targetSmogLevel]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMq = () => setReducedMotion(mq.matches);
    syncMq();
    mq.addEventListener("change", syncMq);
    return () => mq.removeEventListener("change", syncMq);
  }, []);

  useEffect(() => {
    const t0 = performance.now();
    let rafId = 0;

    if (reducedMotion) {
      currentSmogRef.current = targetRef.current;
      setRootCssVariable(
        "--smog-level",
        currentSmogRef.current.toFixed(CSS_DECIMALS)
      );
      const snapTick: ClockTick = {
        elapsedSec: REDUCED_MOTION_ELAPSED_SEC,
        smogLevel: currentSmogRef.current,
        reducedMotion: true,
      };
      subscribersRef.current.forEach((cb) => cb(snapTick));
      return;
    }

    const frame = (now: number) => {
      const target = targetRef.current;
      const next =
        currentSmogRef.current +
        (target - currentSmogRef.current) * CLOCK_EASING;
      currentSmogRef.current = next;
      setRootCssVariable("--smog-level", next.toFixed(CSS_DECIMALS));

      if (!document.hidden) {
        const tick: ClockTick = {
          elapsedSec: (now - t0) / MS_PER_SECOND,
          smogLevel: next,
          reducedMotion: false,
        };
        subscribersRef.current.forEach((cb) => cb(tick));
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, targetSmogLevel]);

  const subscribe = (cb: ClockSubscriber): (() => void) => {
    subscribersRef.current.add(cb);
    return () => {
      subscribersRef.current.delete(cb);
    };
  };

  return {
    targetSmogLevel,
    setTargetSmogLevel,
    reducedMotion,
    subscribe,
  };
}
