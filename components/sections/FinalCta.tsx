"use client";

import { useRef } from "react";
import type { ClockSubscriber } from "@/hooks/useClock";
import { useMotes } from "@/hooks/useMotes";

interface FinalCtaProps {
  readonly subscribe: (cb: ClockSubscriber) => () => void;
  readonly reducedMotion: boolean;
}

/** Final dark call-to-action section with subtle falling motes driven by the shared clock. */
export function FinalCta({ subscribe, reducedMotion }: FinalCtaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useMotes(canvasRef, subscribe, reducedMotion);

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
