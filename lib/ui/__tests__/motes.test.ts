import { describe, expect, it, vi } from "vitest";
import { createMotes, drawMotes, stepMotes, type Mote } from "@/lib/ui/motes";

describe("motes particle helpers", () => {
  it("creates requested count with bounded radius and speed", () => {
    const motes = createMotes(800, 400, 10, () => 0.5);
    expect(motes).toHaveLength(10);
    expect(motes[0]).toEqual({
      x: 400,
      y: 200,
      radius: 1.6,
      speed: 0.35,
    });
  });

  it("advances motes and wraps past bottom edge", () => {
    const motes: Mote[] = [
      { x: 10, y: 10, radius: 1, speed: 2 },
      { x: 20, y: 99, radius: 1, speed: 2 },
    ];
    stepMotes(motes, 200, 100, () => 0.25);
    expect(motes[0]?.y).toBe(12);
    expect(motes[1]?.y).toBe(-4);
    expect(motes[1]?.x).toBe(50);
  });

  it("clears and renders each mote onto CanvasRenderingContext2D", () => {
    const clearRect = vi.fn();
    const beginPath = vi.fn();
    const arc = vi.fn();
    const fill = vi.fn();
    const ctx = {
      clearRect,
      fillStyle: "",
      beginPath,
      arc,
      fill,
    } as unknown as CanvasRenderingContext2D;

    const motes = createMotes(100, 50, 3);
    drawMotes(ctx, 100, 50, motes);
    expect(clearRect).toHaveBeenCalledWith(0, 0, 100, 50);
    expect(beginPath).toHaveBeenCalledTimes(3);
    expect(arc).toHaveBeenCalledTimes(3);
    expect(fill).toHaveBeenCalledTimes(3);
  });
});
