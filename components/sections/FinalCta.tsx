"use client";

import { useEffect, useRef } from "react";
import type { ClockSubscriber } from "@/hooks/useClock";
import { createMotes, drawMotes, stepMotes, type Mote } from "@/lib/ui/motes";

interface FinalCtaProps {
  readonly subscribe: (cb: ClockSubscriber) => () => void;
  readonly reducedMotion: boolean;
}

/** Final dark call-to-action section with subtle falling motes driven by the shared clock. */
export function FinalCta({ subscribe, reducedMotion }: FinalCtaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visibleRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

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
  }, [subscribe, reducedMotion]);

  return (
    <section className="final" aria-labelledby="cta-heading">
      <canvas
        ref={canvasRef}
        data-testid="motes-canvas"
        className="motes-canvas"
        aria-hidden="true"
      />
      <div className="wrap">
        <p className="eyebrow">Start today</p>
        <h2 id="cta-heading">Plan tomorrow&apos;s breath tonight.</h2>
        <p className="lede">
          Takes ten seconds. No sign-up. Your city stays on your device.
        </p>
        <a className="button button--large" href="#top-form">
          Build my budget
        </a>
      </div>
    </section>
  );
}
