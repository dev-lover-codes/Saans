import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, airRateLimiter } from "@/app/api/air/route";
import { fetchApiNinjasAir } from "@/lib/api/apininjas";
import { fetchGroundStation } from "@/lib/api/openaq";
import { createRateLimiter } from "@/lib/api/rateLimit";
import { fetchWaqiAir } from "@/lib/api/waqi";
import { DataGapError, pickWindow24 } from "@/lib/api/window24";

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
    expect(res.pm24[0]).toBe(51); // filled from next
    expect(res.pm24[3]).toBe((52 + 54) / 2);
    expect(res.pm24[23]).toBe(72); // filled from prev
  });

  it("throws DataGapError when more than 3 nulls exist in the 24h slice", () => {
    const { times, pm2_5 } = makeTimesAndValues(48, [1, 2, 3, 4]);
    const nowMs = Date.UTC(2026, 10, 27, 0, 0, 0);
    expect(() => pickWindow24(times, pm2_5, 0, nowMs)).toThrow(DataGapError);
  });

  it("throws DataGapError on short arrays", () => {
    expect(() => pickWindow24(["2026-11-27T00:00"], [10])).toThrow(DataGapError);
  });
});

describe("createRateLimiter", () => {
  it("allows up to limit within window and resets after window passes", () => {
    let clock = 1000;
    const limiter = createRateLimiter({
      limit: 2,
      windowMs: 10_000,
      now: () => clock,
    });
    expect(limiter.check("1.2.3.4").allowed).toBe(true);
    expect(limiter.check("1.2.3.4").allowed).toBe(true);
    const third = limiter.check("1.2.3.4");
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);

    clock += 10_001;
    expect(limiter.check("1.2.3.4").allowed).toBe(true);
  });
});

describe("optional enrichments (OpenAQ & API Ninjas)", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns null immediately when keys are missing", async () => {
    delete process.env.OPENAQ_API_KEY;
    delete process.env.API_NINJAS_API_KEY;
    delete process.env.WAQI_API_TOKEN;
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();
    expect(await fetchApiNinjasAir(28.6, 77.2)).toBeNull();
    expect(await fetchWaqiAir(28.6, 77.2)).toBeNull();
  });

  it("returns structured readings when keys are set and upstream succeeds", async () => {
    process.env.OPENAQ_API_KEY = "test-openaq";
    process.env.API_NINJAS_API_KEY = "test-ninjas";
    process.env.WAQI_API_TOKEN = "test-waqi";

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("openaq.org/v3/locations?")) {
          return new Response(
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
          );
        }
        if (url.includes("openaq.org/v3/locations/101/latest")) {
          return new Response(
            JSON.stringify({ results: [{ sensorsId: 55, value: 142.34 }] }),
            { status: 200 }
          );
        }
        if (url.includes("api-ninjas.com/v1/airquality")) {
          return new Response(
            JSON.stringify({
              overall_aqi: 165,
              "PM2.5": { concentration: 95.4, aqi: 165 },
              PM10: { concentration: 140.2, aqi: 94 },
              NO2: { concentration: 28.1, aqi: 15 },
              O3: { concentration: 41.2, aqi: 38 },
            }),
            { status: 200 }
          );
        }
        if (url.includes("api.waqi.info/feed/geo:")) {
          return new Response(
            JSON.stringify({
              status: "ok",
              data: {
                aqi: 160,
                dominentpol: "pm25",
                city: { name: "Major Dhyan Chand National Stadium, Delhi" },
                iaqi: { pm25: { v: 160 }, pm10: { v: 112 } },
                time: { iso: "2026-11-27T21:00:00+05:30" },
                attributions: [
                  {
                    name: "Delhi Pollution Control Committee",
                    url: "http://dpccairdata.com/",
                  },
                  {
                    name: "World Air Quality Index Project",
                    url: "https://waqi.info/",
                  },
                  {
                    name: "Ignored unsafe url",
                    url: "javascript:alert(1)",
                  },
                ],
              },
            }),
            { status: 200 }
          );
        }
        return new Response("not found", { status: 404 });
      })
    );

    const gs = await fetchGroundStation(28.6, 77.2);
    expect(gs).toEqual({ value: 142.3, distanceKm: 3.2, name: "ITO Station" });

    const ninjas = await fetchApiNinjasAir(28.6, 77.2);
    expect(ninjas).toEqual({
      overallAqi: 165,
      pm25: 95.4,
      pm10: 140.2,
      no2: 28.1,
      o3: 41.2,
      source: "api-ninjas",
    });

    const waqi = await fetchWaqiAir(28.6, 77.2);
    expect(waqi).toEqual({
      aqi: 160,
      stationName: "Major Dhyan Chand National Stadium, Delhi",
      pm25Aqi: 160,
      pm10Aqi: 112,
      dominantPollutant: "pm25",
      updatedAt: "2026-11-27T21:00:00+05:30",
      attributions: [
        {
          name: "Delhi Pollution Control Committee",
          url: "http://dpccairdata.com/",
        },
        {
          name: "World Air Quality Index Project",
          url: "https://waqi.info/",
        },
      ],
      source: "waqi",
    });
  });

  it("silently returns null if OpenAQ, API Ninjas, or WAQI throws or returns 500", async () => {
    process.env.OPENAQ_API_KEY = "test-openaq";
    process.env.API_NINJAS_API_KEY = "test-ninjas";
    process.env.WAQI_API_TOKEN = "test-waqi";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("error", { status: 500 }))
    );
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();
    expect(await fetchApiNinjasAir(28.6, 77.2)).toBeNull();
    expect(await fetchWaqiAir(28.6, 77.2)).toBeNull();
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
        "x-forwarded-for": "10.0.0.1",
        ...headers,
      },
    });
  }

  it("returns 200 with 24h pm24 payload for a valid city", async () => {
    const { times, pm2_5 } = makeTimesAndValues(48);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("geocoding-api.open-meteo.com")) {
          return new Response(
            JSON.stringify({
              results: [
                { name: "Delhi", country: "India", latitude: 28.65, longitude: 77.23 },
              ],
            }),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({
            utc_offset_seconds: 19800,
            hourly: { time: times, pm2_5 },
          }),
          { status: 200 }
        );
      })
    );

    const res = await GET(makeReq("?city=Delhi"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=900");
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
    expect((await GET(makeReq("?city=%3Cscript%3Ealert(1)%3C/script%3E"))).status).toBe(
      400
    );
    const noUaReq = new Request("http://localhost:3000/api/air?city=Delhi");
    expect((await GET(noUaReq)).status).toBe(400);
  });

  it("returns 404 when geocoding finds no city", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ results: [] }), { status: 200 }))
    );
    const res = await GET(makeReq("?city=Nowhereville"));
    expect(res.status).toBe(404);
  });

  it("returns 502 on upstream 500, timeout, or malformed JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("server down", { status: 500 }))
    );
    expect((await GET(makeReq("?city=Delhi"))).status).toBe(502);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        const err = new Error("aborted");
        err.name = "AbortError";
        throw err;
      })
    );
    expect((await GET(makeReq("?city=Delhi"))).status).toBe(502);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("not-json", { status: 200 }))
    );
    expect((await GET(makeReq("?city=Delhi"))).status).toBe(502);
  });

  it("returns 429 when rate limit is exceeded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ results: [] }), { status: 200 }))
    );
    for (let i = 0; i < 20; i++) {
      await GET(makeReq("?city=Delhi"));
    }
    const limited = await GET(makeReq("?city=Delhi"));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBeTruthy();
  });
});
