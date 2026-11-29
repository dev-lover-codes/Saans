"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { ClockSubscriber } from "@/hooks/useClock";
import { createMotes, drawMotes, stepMotes, type Mote } from "@/lib/ui/motes";

/** Drives falling CTA canvas motes when `canvasRef` intersects the viewport. */
export function useMotes(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  subscribe: (cb: ClockSubscriber) => () => void,
  reducedMotion: boolean
): void {
  const visibleRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let motes: Mote[] = [];
    const sizeCanvas = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      motes = reducedMotion ? [] : createMotes(canvas.width, canvas.height);
    };
    sizeCanvas();
    window.addEventListener("resize", sizeCanvas);

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visibleRef.current = entries[0]?.isIntersecting ?? false;
            },
            { threshold: 0 }
          )
        : null;
    observer?.observe(canvas);

    const unsubscribe = subscribe(() => {
      if (!visibleRef.current || reducedMotion) return;
      stepMotes(motes, canvas.width, canvas.height);
      drawMotes(ctx, canvas.width, canvas.height, motes);
    });
    return () => {
      unsubscribe();
      observer?.disconnect();
      window.removeEventListener("resize", sizeCanvas);
    };
  }, [canvasRef, subscribe, reducedMotion]);
}
