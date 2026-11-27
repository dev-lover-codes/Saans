import { describe, expect, it, vi } from "vitest";
import { initFogProgram } from "@/lib/ui/fogShader";

describe("initFogProgram", () => {
  it("returns null when WebGL2 is unavailable", () => {
    const canvas = document.createElement("canvas");
    vi.spyOn(canvas, "getContext").mockReturnValue(null);
    expect(initFogProgram(canvas)).toBeNull();
  });

  it("initializes shaders, buffers, and uniforms when WebGL2 succeeds", () => {
    const canvas = document.createElement("canvas");
    const mockGl = {
      VERTEX_SHADER: 1,
      FRAGMENT_SHADER: 2,
      COMPILE_STATUS: 3,
      LINK_STATUS: 4,
      ARRAY_BUFFER: 5,
      STATIC_DRAW: 6,
      FLOAT: 7,
      BLEND: 8,
      ONE: 9,
      ONE_MINUS_SRC_ALPHA: 10,
      createProgram: vi.fn(() => ({})),
      createShader: vi.fn(() => ({})),
      shaderSource: vi.fn(),
      compileShader: vi.fn(),
      getShaderParameter: vi.fn(() => true),
      getShaderInfoLog: vi.fn(() => ""),
      deleteShader: vi.fn(),
      attachShader: vi.fn(),
      linkProgram: vi.fn(),
      getProgramParameter: vi.fn(() => true),
      useProgram: vi.fn(),
      createBuffer: vi.fn(() => ({})),
      bindBuffer: vi.fn(),
      bufferData: vi.fn(),
      getAttribLocation: vi.fn(() => 0),
      enableVertexAttribArray: vi.fn(),
      vertexAttribPointer: vi.fn(),
      enable: vi.fn(),
      blendFunc: vi.fn(),
      getUniformLocation: vi.fn(() => ({})),
    };

    vi.spyOn(canvas, "getContext").mockReturnValue(
      mockGl as unknown as RenderingContext
    );

    const program = initFogProgram(canvas);
    expect(program).not.toBeNull();
    expect(mockGl.linkProgram).toHaveBeenCalledTimes(1);
  });

  it("returns null if shader compilation fails", () => {
    const canvas = document.createElement("canvas");
    const mockGl = {
      VERTEX_SHADER: 1,
      FRAGMENT_SHADER: 2,
      COMPILE_STATUS: 3,
      createProgram: vi.fn(() => ({})),
      createShader: vi.fn(() => ({})),
      shaderSource: vi.fn(),
      compileShader: vi.fn(),
      getShaderParameter: vi.fn(() => false),
      getShaderInfoLog: vi.fn(() => "bad shader"),
      deleteShader: vi.fn(),
    };
    vi.spyOn(canvas, "getContext").mockReturnValue(
      mockGl as unknown as RenderingContext
    );
    expect(initFogProgram(canvas)).toBeNull();
  });
});
