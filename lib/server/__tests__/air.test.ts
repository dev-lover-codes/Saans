import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/air/route";
import { airRateLimiter } from "@/lib/server/limiters";
import { fetchGroundStation } from "@/lib/server/openaq";
import { DataGapError, pickWindow24 } from "@/lib/server/window24";

function reqUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  return input instanceof Request ? input.url : input.href;
}

function makeTimesAndValues(count = 48, nullIndices: number[] = []) {
  const base = Date.UTC(2026, 10, 27, 0, 0, 0);
  const times: string[] = [];
  const pm2_5: (number | null)[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(base + i * 3600_000);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    const hh = String(d.getUTCHours()).padStart(2, "0");
    times.push(`${yyyy}-${mm}-${dd}T${hh}:00`);
    pm2_5.push(nullIndices.includes(i) ? null : 50 + i);
  }
  return { times, pm2_5 };
}

describe("pickWindow24", () => {
  it("selects 24 consecutive readings starting at current local hour", () => {
    const { times, pm2_5 } = makeTimesAndValues(48);
    const nowMs = Date.UTC(2026, 10, 27, 5, 20, 0);
    const res = pickWindow24(times, pm2_5, 0, nowMs);
    expect(res.startHour).toBe(5);
    expect(res.pm24).toHaveLength(24);
    expect(res.pm24[0]).toBe(55);
  });

  it("fills up to 3 null gaps via neighbour average", () => {
    const { times, pm2_5 } = makeTimesAndValues(48, [0, 3, 23]);
    const nowMs = Date.UTC(2026, 10, 27, 0, 0, 0);
    const res = pickWindow24(times, pm2_5, 0, nowMs);
    expect(res.pm24[0]).toBe(51);
    expect(res.pm24[3]).toBe((52 + 54) / 2);
    expect(res.pm24[23]).toBe(72);
  });

  it("throws DataGapError when more than 3 nulls exist in the 24h slice", () => {
    const { times, pm2_5 } = makeTimesAndValues(48, [1, 2, 3, 4]);
    const nowMs = Date.UTC(2026, 10, 27, 0, 0, 0);
    expect(() => pickWindow24(times, pm2_5, 0, nowMs)).toThrow(DataGapError);
  });

  it("throws DataGapError on short arrays and handles missing-T ISO strings + NO_VALID_DATA", () => {
    expect(() => pickWindow24(["2026-11-27T00:00"], [10])).toThrow(
      DataGapError
    );
    const { times, pm2_5 } = makeTimesAndValues(48, [21, 22, 23]);
    times[0] = "invalid-iso";
    const res = pickWindow24(times, pm2_5, 0, Date.UTC(2026, 10, 27, 0, 0, 0));
    expect(res.startHour).toBe(0);
    expect(res.pm24[23]).toBe(70);

    const allNull = Array.from({ length: 24 }, () => null);
    expect(() =>
      pickWindow24(
        makeTimesAndValues(24).times,
        allNull,
        0,
        Date.UTC(2026, 10, 27, 0, 0, 0)
      )
    ).toThrow(DataGapError);
  });
});

describe("optional OpenAQ ground station", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns null immediately when OPENAQ_API_KEY is missing", async () => {
    delete process.env.OPENAQ_API_KEY;
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();
  });

  it("returns structured reading when key is set and upstream succeeds", async () => {
    process.env.OPENAQ_API_KEY = "test-openaq";

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = reqUrl(input);
        if (url.includes("openaq.org/v3/locations?")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                results: [
                  {
                    id: 101,
                    name: "ITO Station",
                    distance: 3200,
                    sensors: [{ id: 55, parameter: { name: "pm25" } }],
                  },
                ],
              }),
              { status: 200 }
            )
          );
        }
        if (url.includes("openaq.org/v3/locations/101/latest")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({ results: [{ sensorsId: 55, value: 142.34 }] }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(new Response("not found", { status: 404 }));
      })
    );

    const gs = await fetchGroundStation(28.6, 77.2);
    expect(gs).toEqual({ value: 142.3, distanceKm: 3.2, name: "ITO Station" });
  });

  it("silently returns null if OpenAQ returns 500, invalid JSON, empty results, missing sensor, or rejects", async () => {
    process.env.OPENAQ_API_KEY = "test-openaq";
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response("error", { status: 500 })))
    );
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ bad: true }), { status: 200 })
        )
      )
    );
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ results: [] }), { status: 200 })
        )
      )
    );
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = reqUrl(input);
        if (url.includes("locations?")) {
          return Promise.resolve(
            new Response(JSON.stringify({ results: [{ id: 5 }] }), {
              status: 200,
            })
          );
        }
        return Promise.resolve(new Response("down", { status: 502 }));
      })
    );
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = reqUrl(input);
        if (url.includes("locations?")) {
          return Promise.resolve(
            new Response(JSON.stringify({ results: [{ id: 5 }] }), {
              status: 200,
            })
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ bad: true }), { status: 200 })
        );
      })
    );
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = reqUrl(input);
        if (url.includes("locations?")) {
          return Promise.resolve(
            new Response(JSON.stringify({ results: [{ id: 5 }] }), {
              status: 200,
            })
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ results: [] }), { status: 200 })
        );
      })
    );
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = reqUrl(input);
        if (url.includes("locations?")) {
          return Promise.resolve(
            new Response(JSON.stringify({ results: [{ id: 5 }] }), {
              status: 200,
            })
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({ results: [{ sensorsId: 1, value: 42.2 }] }),
            { status: 200 }
          )
        );
      })
    );
    expect(await fetchGroundStation(28.6, 77.2)).toEqual({
      value: 42.2,
      distanceKm: 0,
      name: "Nearest station",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("network")))
    );
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();
  });
});

describe("GET /api/air", () => {
  beforeEach(() => {
    airRateLimiter.reset();
    vi.restoreAllMocks();
  });

  function makeReq(query: string, headers: Record<string, string> = {}) {
    return new Request(`http://localhost:3000/api/air${query}`, {
      headers: {
        "user-agent": "Vitest/1.0",
        "x-vercel-forwarded-for": "198.51.100.1",
        ...headers,
      },
    });
  }

  it("returns 200 with 24h pm24 payload and security headers for a valid city", async () => {
    const { times, pm2_5 } = makeTimesAndValues(48);
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = reqUrl(input);
        if (url.includes("geocoding-api.open-meteo.com")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                results: [
                  {
                    name: "Delhi",
                    country: "India",
                    latitude: 28.65,
                    longitude: 77.23,
                  },
                ],
              }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              utc_offset_seconds: 19800,
              hourly: { time: times, pm2_5 },
            }),
            { status: 200 }
          )
        );
      })
    );

    const res = await GET(makeReq("?city=Delhi"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=900");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    const body = (await res.json()) as {
      place: string;
      pm24: number[];
      source: string;
    };
    expect(body.place).toBe("Delhi");
    expect(body.source).toBe("open-meteo");
    expect(body.pm24).toHaveLength(24);
  });

  it("rejects empty, oversized, script-tag cities and missing User-Agent with 400", async () => {
    expect((await GET(makeReq("?city="))).status).toBe(400);
    expect((await GET(makeReq(`?city=${"a".repeat(200)}`))).status).toBe(400);
    expect(
      (await GET(makeReq("?city=%3Cscript%3Ealert(1)%3C/script%3E"))).status
    ).toBe(400);
    const noUaReq = new Request("http://localhost:3000/api/air?city=Delhi");
    expect((await GET(noUaReq)).status).toBe(400);
  });

  it("returns 404 when geocoding finds no city", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ results: [] }), { status: 200 })
        )
      )
    );
    const res = await GET(makeReq("?city=Nowhereville"));
    expect(res.status).toBe(404);
  });

  it("returns 502 on upstream 500, timeout, or malformed JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response("server down", { status: 500 })))
    );
    expect((await GET(makeReq("?city=Delhi"))).status).toBe(502);

    vi.stubGlobal(
      "fetch",
      vi.fn(() => {
        const err = new Error("aborted");
        err.name = "AbortError";
        return Promise.reject(err);
      })
    );
    expect((await GET(makeReq("?city=Delhi"))).status).toBe(502);

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response("not-json", { status: 200 })))
    );
    expect((await GET(makeReq("?city=Delhi"))).status).toBe(502);

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = reqUrl(input);
        if (url.includes("geocoding-api.open-meteo.com")) {
          return Promise.resolve(
            new Response(JSON.stringify({ results: "bad" }), {
              status: 200,
            })
          );
        }
        return Promise.resolve(new Response("{}", { status: 200 }));
      })
    );
    expect((await GET(makeReq("?city=Delhi"))).status).toBe(502);

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = reqUrl(input);
        if (url.includes("geocoding-api.open-meteo.com")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                results: [{ name: "Delhi", latitude: 28.6, longitude: 77.2 }],
              }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ wrong: true }), { status: 200 })
        );
      })
    );
    expect((await GET(makeReq("?city=Delhi"))).status).toBe(502);
  });

  it("returns 429 when rate limit is exceeded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ results: [] }), { status: 200 })
        )
      )
    );
    for (let i = 0; i < 20; i++) {
      await GET(makeReq("?city=Delhi"));
    }
    const limited = await GET(makeReq("?city=Delhi"));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBeTruthy();
  });
});
