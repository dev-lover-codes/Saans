"use client";

import { useEffect, useRef, useState } from "react";
import type { ClockSubscriber } from "@/hooks/useClock";
import { initFogProgram } from "@/lib/ui/fogShader";

const MAX_FOG_DPR = 1.5;
const FOG_RESOLUTION_SCALE = 0.5;
const MIN_FOG_DIMENSION = 2;
const FOG_QUAD_VERTICES = 4;

interface FogCanvasProps {
  readonly subscribe: (cb: ClockSubscriber) => () => void;
}

/**
 * Half-resolution WebGL2 fog canvas driven by the single shared clock.
 * Pauses when hero scrolls offscreen and falls back to a CSS gradient if WebGL2 fails.
 */
export function FogCanvas({ subscribe }: FogCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visibleRef = useRef(true);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const target = canvasRef.current?.parentElement;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const program = initFogProgram(canvas);
    if (!program) {
      setWebglFailed(true);
      return;
    }

    const sizeFog = () => {
      const scale =
        Math.min(window.devicePixelRatio || 1, MAX_FOG_DPR) *
        FOG_RESOLUTION_SCALE;
      canvas.width = Math.max(
        MIN_FOG_DIMENSION,
        Math.floor(canvas.clientWidth * scale)
      );
      canvas.height = Math.max(
        MIN_FOG_DIMENSION,
        Math.floor(canvas.clientHeight * scale)
      );
      program.gl.viewport(0, 0, canvas.width, canvas.height);
    };

    sizeFog();
    window.addEventListener("resize", sizeFog);

    const unsubscribe = subscribe((tick) => {
      if (!visibleRef.current) return;
      const { gl, uK, uT, uR } = program;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uK, tick.smogLevel);
      gl.uniform1f(uT, tick.elapsedSec);
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, FOG_QUAD_VERTICES);
    });

    return () => {
      unsubscribe();
      window.removeEventListener("resize", sizeFog);
    };
  }, [subscribe]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="fog-canvas"
      className="fog-canvas"
      aria-hidden="true"
      style={
        webglFailed
          ? {
              background:
                "radial-gradient(120% 60% at 50% 100%, rgba(217,165,102,calc(.3 + var(--smog-level)*.5)), transparent 70%)",
            }
          : undefined
      }
    />
  );
}
