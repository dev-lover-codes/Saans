import { describe, expect, it, vi } from "vitest";
import { initFogProgram } from "@/lib/ui/fogShader";
import { createMockWebGl2 } from "@/test/fixtures";

function canvasWithGl(gl: unknown): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  vi.spyOn(canvas, "getContext").mockReturnValue(gl as RenderingContext | null);
  return canvas;
}

describe("initFogProgram", () => {
  it("returns null when WebGL2 is unavailable or getContext throws", () => {
    expect(initFogProgram(canvasWithGl(null))).toBeNull();

    const throwing = document.createElement("canvas");
    vi.spyOn(throwing, "getContext").mockImplementation(() => {
      throw new Error("no gl");
    });
    expect(initFogProgram(throwing)).toBeNull();
  });

  it("initializes shaders, buffers, and uniforms when WebGL2 succeeds", () => {
    const mockGl = createMockWebGl2();
    const program = initFogProgram(canvasWithGl(mockGl));
    expect(program).not.toBeNull();
    expect(mockGl.linkProgram).toHaveBeenCalledTimes(1);
  });

  it("returns null across shader compile, allocation, and link failures", () => {
    const compileFailGl = {
      ...createMockWebGl2(),
      getShaderParameter: vi.fn(() => false),
      getShaderInfoLog: vi.fn(() => "bad shader"),
    };
    expect(initFogProgram(canvasWithGl(compileFailGl))).toBeNull();

    const allocFailGl = {
      ...createMockWebGl2(),
      createProgram: vi.fn<() => unknown>(() => null),
      createShader: vi.fn<() => unknown>(() => null),
      getShaderInfoLog: vi.fn(() => null),
      getProgramParameter: vi.fn(() => false),
    };
    const canvas = canvasWithGl(allocFailGl);
    expect(initFogProgram(canvas)).toBeNull();

    allocFailGl.createProgram.mockReturnValue({});
    expect(initFogProgram(canvas)).toBeNull();

    allocFailGl.createShader.mockReturnValue({});
    expect(initFogProgram(canvas)).toBeNull();
  });
});
