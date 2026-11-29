"use client";

import { useEffect, useRef } from "react";
import type { ClockSubscriber } from "@/hooks/useClock";

const MOTE_COUNT = 50;
const MOTE_RADIUS_SPAN = 2;
const MOTE_RADIUS_MIN = 0.6;
const MOTE_SPEED_SPAN = 0.4;
const MOTE_SPEED_MIN = 0.15;
const MOTE_RESET_Y = -4;
const FULL_CIRCLE_RAD = 6.283;

interface Mote {
  x: number;
  y: number;
  r: number;
  v: number;
}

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
      motes = [];
      if (reducedMotion) return;
      for (let i = 0; i < MOTE_COUNT; i++) {
        motes.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * MOTE_RADIUS_SPAN + MOTE_RADIUS_MIN,
          v: Math.random() * MOTE_SPEED_SPAN + MOTE_SPEED_MIN,
        });
      }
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
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(255,197,138,.55)";
      for (const mote of motes) {
        mote.y += mote.v;
        if (mote.y > canvas.height) {
          mote.y = MOTE_RESET_Y;
          mote.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.r, 0, FULL_CIRCLE_RAD);
        ctx.fill();
      }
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
        <p className="eyebrow" style={{ color: "#ffc58a" }}>
          Start today
        </p>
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
