import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/air/route";
import { airRateLimiter } from "@/lib/server/limiters";
import {
  jsonResponse,
  makeApiRequest,
  makeHourlySeries,
  mockFetchOnce,
  reqUrl,
} from "@/test/fixtures";

describe("GET /api/air", () => {
  beforeEach(() => {
    airRateLimiter.reset();
    vi.restoreAllMocks();
  });

  it("returns 200 with 24h pm24 payload and security headers for a valid city", async () => {
    const { times, pm2_5 } = makeHourlySeries(48);
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(
          reqUrl(input).includes("geocoding-api.open-meteo.com")
            ? jsonResponse({
                results: [
                  {
                    name: "Delhi",
                    country: "India",
                    latitude: 28.65,
                    longitude: 77.23,
                  },
                ],
              })
            : jsonResponse({
                utc_offset_seconds: 19800,
                hourly: { time: times, pm2_5 },
              })
        )
      )
    );

    const res = await GET(makeApiRequest("/api/air?city=Delhi"));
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
    expect((await GET(makeApiRequest("/api/air?city="))).status).toBe(400);
    expect(
      (await GET(makeApiRequest(`/api/air?city=${"a".repeat(200)}`))).status
    ).toBe(400);
    expect(
      (
        await GET(
          makeApiRequest("/api/air?city=%3Cscript%3Ealert(1)%3C/script%3E")
        )
      ).status
    ).toBe(400);
    expect(
      (await GET(new Request("http://localhost:3000/api/air?city=Delhi")))
        .status
    ).toBe(400);
  });

  it("returns 404 when geocoding finds no city", async () => {
    mockFetchOnce({ results: [] });
    const res = await GET(makeApiRequest("/api/air?city=Nowhereville"));
    expect(res.status).toBe(404);
  });

  it.each([
    [
      "upstream HTTP 500",
      () => Promise.resolve(new Response("down", { status: 500 })),
    ],
    [
      "timeout AbortError",
      () =>
        Promise.reject(
          Object.assign(new Error("aborted"), { name: "AbortError" })
        ),
    ],
    [
      "malformed JSON",
      () => Promise.resolve(new Response("not-json", { status: 200 })),
    ],
    [
      "geocoding schema error",
      (url: string) =>
        Promise.resolve(
          jsonResponse(
            url.includes("geocoding-api.open-meteo.com")
              ? { results: "bad" }
              : {}
          )
        ),
    ],
    [
      "forecast schema error",
      (url: string) =>
        Promise.resolve(
          jsonResponse(
            url.includes("geocoding-api.open-meteo.com")
              ? {
                  results: [{ name: "Delhi", latitude: 28.6, longitude: 77.2 }],
                }
              : { wrong: true }
          )
        ),
    ],
  ])("returns 502 on %s", async (_, responder) => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => responder(reqUrl(input)))
    );
    expect((await GET(makeApiRequest("/api/air?city=Delhi"))).status).toBe(502);
  });

  it("returns 429 when rate limit is exceeded", async () => {
    mockFetchOnce({ results: [] });
    for (let i = 0; i < 20; i++) {
      await GET(makeApiRequest("/api/air?city=Delhi"));
    }
    const limited = await GET(makeApiRequest("/api/air?city=Delhi"));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBeTruthy();
  });
});
