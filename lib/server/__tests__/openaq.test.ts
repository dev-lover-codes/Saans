import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchGroundStation } from "@/lib/server/openaq";
import { jsonResponse, reqUrl } from "@/test/fixtures";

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
            jsonResponse({
              results: [
                {
                  id: 101,
                  name: "ITO Station",
                  distance: 3200,
                  sensors: [{ id: 55, parameter: { name: "pm25" } }],
                },
              ],
            })
          );
        }
        return Promise.resolve(
          jsonResponse({ results: [{ sensorsId: 55, value: 142.34 }] })
        );
      })
    );
    expect(await fetchGroundStation(28.6, 77.2)).toEqual({
      value: 142.3,
      distanceKm: 3.2,
      name: "ITO Station",
    });
  });

  it.each([
    [
      "locations HTTP 500",
      () => Promise.resolve(new Response("err", { status: 500 })),
    ],
    [
      "locations invalid JSON",
      () => Promise.resolve(jsonResponse({ bad: true })),
    ],
    ["locations empty", () => Promise.resolve(jsonResponse({ results: [] }))],
    ["network rejection", () => Promise.reject(new Error("network"))],
    [
      "latest HTTP 502",
      (url: string) =>
        Promise.resolve(
          url.includes("locations?")
            ? jsonResponse({ results: [{ id: 5 }] })
            : new Response("down", { status: 502 })
        ),
    ],
    [
      "latest invalid JSON",
      (url: string) =>
        Promise.resolve(
          url.includes("locations?")
            ? jsonResponse({ results: [{ id: 5 }] })
            : jsonResponse({ bad: true })
        ),
    ],
    [
      "latest empty readings",
      (url: string) =>
        Promise.resolve(
          url.includes("locations?")
            ? jsonResponse({ results: [{ id: 5 }] })
            : jsonResponse({ results: [] })
        ),
    ],
  ])("silently returns null on %s", async (_, responder) => {
    process.env.OPENAQ_API_KEY = "test-openaq";
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => responder(reqUrl(input)))
    );
    expect(await fetchGroundStation(28.6, 77.2)).toBeNull();
  });

  it("uses fallback station name and first sensor reading when sensors array is absent", async () => {
    process.env.OPENAQ_API_KEY = "test-openaq";
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(
          reqUrl(input).includes("locations?")
            ? jsonResponse({ results: [{ id: 5 }] })
            : jsonResponse({ results: [{ sensorsId: 1, value: 42.2 }] })
        )
      )
    );
    expect(await fetchGroundStation(28.6, 77.2)).toEqual({
      value: 42.2,
      distanceKm: 0,
      name: "Nearest station",
    });
  });
});
