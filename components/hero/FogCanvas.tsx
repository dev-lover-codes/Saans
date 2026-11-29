"use client";

import { useRef } from "react";
import type { ClockSubscriber } from "@/hooks/useClock";
import { useFogRenderer } from "@/hooks/useFogRenderer";

interface FogCanvasProps {
  readonly subscribe: (cb: ClockSubscriber) => () => void;
}

/**
 * Half-resolution WebGL2 fog canvas driven by the single shared clock.
 * Pauses when hero scrolls offscreen and falls back to a CSS gradient if WebGL2 fails.
 */
export function FogCanvas({ subscribe }: FogCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const webglFailed = useFogRenderer(canvasRef, subscribe);

  return (
    <canvas
      ref={canvasRef}
      data-testid="fog-canvas"
      className={webglFailed ? "fog-canvas fog-canvas--fallback" : "fog-canvas"}
      aria-hidden="true"
    />
  );
}
