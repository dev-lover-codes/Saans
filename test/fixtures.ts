import { vi } from "vitest";
import type { ClockTick } from "@/hooks/useClock";
import { SAMPLE_PM24 } from "@/lib/model/constants";

/** Extracts the URL string from a mocked `fetch` first argument. */
export function reqUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  return input instanceof Request ? input.url : input.href;
}

/** Deterministic mock payload matching `AirResponseSchema`. */
export const SAMPLE_AIR_PAYLOAD = {
  place: "Delhi",
  country: "India",
  lat: 28.65,
  lon: 77.23,
  startHour: 0,
  pm24: [...SAMPLE_PM24],
  source: "open-meteo" as const,
  fetchedAt: "2026-11-28T00:00:00.000Z",
};

/** Installs a deterministic `window.matchMedia` mock in jsdom. */
export function mockMatchMedia(reducedMotion: boolean): void {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn(() => ({
      matches: reducedMotion,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  });
}

/** Minimal WebGL2 mock implementing the calls made by `initFogProgram` and `FogCanvas`. */
export function createMockWebGl2() {
  return {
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
    COLOR_BUFFER_BIT: 16384,
    TRIANGLE_STRIP: 5,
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
    viewport: vi.fn(),
    clearColor: vi.fn(),
    clear: vi.fn(),
    uniform1f: vi.fn(),
    uniform2f: vi.fn(),
    drawArrays: vi.fn(),
  };
}

/** Creates a manual clock subscription harness for `FogCanvas` and `FinalCta` tests. */
export function createClockHarness() {
  const callbacks: Array<(tick: ClockTick) => void> = [];
  const subscribe = (cb: (tick: ClockTick) => void) => {
    callbacks.push(cb);
    return () => {};
  };
  const emit = (tick: ClockTick) => {
    callbacks.forEach((cb) => cb(tick));
  };
  return { subscribe, emit };
}
