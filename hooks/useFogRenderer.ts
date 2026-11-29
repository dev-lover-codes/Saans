"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { ClockSubscriber, ClockTick } from "@/hooks/useClock";
import { initFogProgram, type FogProgram } from "@/lib/ui/fogShader";

const MAX_FOG_DPR = 1.5;
const FOG_RESOLUTION_SCALE = 0.5;
const MIN_FOG_DIMENSION = 2;
const FOG_QUAD_VERTICES = 4;

function sizeFogCanvas(canvas: HTMLCanvasElement, program: FogProgram): void {
  const scale =
    Math.min(window.devicePixelRatio || 1, MAX_FOG_DPR) * FOG_RESOLUTION_SCALE;
  canvas.width = Math.max(
    MIN_FOG_DIMENSION,
    Math.floor(canvas.clientWidth * scale)
  );
  canvas.height = Math.max(
    MIN_FOG_DIMENSION,
    Math.floor(canvas.clientHeight * scale)
  );
  program.gl.viewport(0, 0, canvas.width, canvas.height);
}

function drawFogFrame(
  canvas: HTMLCanvasElement,
  program: FogProgram,
  tick: ClockTick
): void {
  const { gl, uK, uT, uR } = program;
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(uK, tick.smogLevel);
  gl.uniform1f(uT, tick.elapsedSec);
  gl.uniform2f(uR, canvas.width, canvas.height);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, FOG_QUAD_VERTICES);
}

/**
 * Manages the half-resolution WebGL2 fog shader lifecycle on `canvasRef`,
 * returning `true` when WebGL2 initialization fails so CSS fallback engages.
 */
export function useFogRenderer(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  subscribe: (cb: ClockSubscriber) => () => void
): boolean {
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
  }, [canvasRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const program = initFogProgram(canvas);
    if (!program) {
      setWebglFailed(true);
      return;
    }
    const onResize = () => sizeFogCanvas(canvas, program);
    onResize();
    window.addEventListener("resize", onResize);
    const unsubscribe = subscribe((tick) => {
      if (visibleRef.current) drawFogFrame(canvas, program, tick);
    });
    return () => {
      unsubscribe();
      window.removeEventListener("resize", onResize);
    };
  }, [canvasRef, subscribe]);

  return webglFailed;
}
