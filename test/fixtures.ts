import { vi } from "vitest";
import type { ClockTick } from "@/hooks/useClock";
import { SAMPLE_PM24 } from "@/lib/model/constants";

/** Builds an hourly ISO timestamp + PM2.5 test series with optional null indices. */
export function makeHourlySeries(count = 48, nullIndices: number[] = []) {
  const base = Date.UTC(2026, 10, 27, 0, 0, 0);
  const times: string[] = [];
  const pm2_5: (number | null)[] = [];
  for (let i = 0; i < count; i++) {
    const date = new Date(base + i * 3600_000);
    const yyyy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(date.getUTCDate()).padStart(2, "0");
    const hh = String(date.getUTCHours()).padStart(2, "0");
    times.push(`${yyyy}-${mm}-${dd}T${hh}:00`);
    pm2_5.push(nullIndices.includes(i) ? null : 50 + i);
  }
  return { times, pm2_5 };
}

/** Extracts the URL string from a mocked `fetch` first argument. */
export function reqUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  return input instanceof Request ? input.url : input.href;
}

/** Builds a JSON `Response` with status `status` (default `200`). */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

/** Installs a `fetch` mock returning one response across all calls. */
export function mockFetchOnce(body: unknown, status = 200) {
  const spy = vi.fn(() => Promise.resolve(jsonResponse(body, status)));
  vi.stubGlobal("fetch", spy);
  return spy;
}

/** Installs a sequential `fetch` mock from response factories (`Response | Error`). */
export function mockFetchSequence(steps: ReadonlyArray<Response | Error>) {
  const spy = vi.fn();
  for (const step of steps) {
    if (step instanceof Error) {
      spy.mockRejectedValueOnce(step);
    } else {
      spy.mockResolvedValueOnce(step);
    }
  }
  vi.stubGlobal("fetch", spy);
  return spy;
}

/** Builds a same-origin `Request` with standard User-Agent and IP headers for route tests. */
export function makeApiRequest(
  path: string,
  options: {
    readonly method?: "GET" | "POST";
    readonly body?: unknown;
    readonly headers?: Record<string, string>;
  } = {}
): Request {
  const { method = "GET", body, headers = {} } = options;
  const baseHeaders: Record<string, string> = {
    "user-agent": "Vitest/1.0",
    "x-vercel-forwarded-for": "198.51.100.1",
    ...(method === "POST"
      ? {
          "Content-Type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
        }
      : {}),
    ...headers,
  };
  return new Request(`http://localhost:3000${path}`, {
    method,
    headers: baseHeaders,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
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
