import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAirData } from "@/hooks/useAirData";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import {
  jsonResponse,
  mockFetchOnce,
  mockFetchSequence,
  SAMPLE_AIR_PAYLOAD,
} from "@/test/fixtures";

function airPayloadForPm(pm: number, country = "") {
  return jsonResponse({
    place: "TestCity",
    country,
    lat: 10,
    lon: 20,
    startHour: 0,
    pm24: Array.from({ length: 24 }, () => pm),
    source: "open-meteo",
    fetchedAt: "2026-11-28T00:00:00.000Z",
    groundStation: { value: pm, distanceKm: 1.5, name: "SensorA" },
  });
}

describe("useAirData", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads Delhi on mount and transitions to Live on valid response", async () => {
    const onSkyTarget = vi.fn();
    mockFetchOnce({ ...SAMPLE_AIR_PAYLOAD, pm24: [...SAMPLE_PM24] });

    const { result } = renderHook(() => useAirData(onSkyTarget));
    await waitFor(() => expect(result.current.air.source).toBe("Live"));
    expect(result.current.air.place).toBe("Delhi, India");
    expect(onSkyTarget).toHaveBeenCalled();

    act(() => {
      result.current.setHousehold("school-family");
    });
    expect(result.current.household).toBe("school-family");
  });

  it("handles 404, short input, 429, 400, schema mismatch, and network errors", async () => {
    const onSkyTarget = vi.fn();
    mockFetchSequence([
      jsonResponse({ error: "CITY_NOT_FOUND" }, 404),
      jsonResponse({}, 429),
      jsonResponse({}, 400),
      jsonResponse({ invalid: true }),
      new Error("offline"),
    ]);

    const { result } = renderHook(() => useAirData(onSkyTarget));
    await waitFor(() =>
      expect(result.current.air.statusMessage).toContain("not find that city")
    );
    expect(result.current.air.source).toBe("Sample");

    const errorCases: ReadonlyArray<readonly [string, string]> = [
      ["x", "at least 2 letters"],
      ["Mumbai", "Too many requests"],
      ["Mumbai", "letters, spaces"],
      ["Mumbai", "unexpected air data"],
      ["Mumbai", "not reachable"],
    ];

    for (const [city, expected] of errorCases) {
      await act(async () => {
        await result.current.searchCity(city);
      });
      expect(result.current.air.statusMessage).toContain(expected);
    }
  });

  it("maps sky target tiers across PM levels and restores cached prefs", async () => {
    window.localStorage.setItem(
      "saans.prefs.v1",
      JSON.stringify({ city: "Oslo", household: "outdoor-worker" })
    );
    const onSkyTarget = vi.fn();
    mockFetchSequence([
      airPayloadForPm(15),
      airPayloadForPm(30, "CountryA"),
      airPayloadForPm(60),
      airPayloadForPm(110),
    ]);

    const { result } = renderHook(() => useAirData(onSkyTarget));
    await waitFor(() => expect(result.current.air.place).toBe("TestCity"));
    expect(onSkyTarget).toHaveBeenLastCalledWith(0);

    const tiers: ReadonlyArray<readonly [string, number]> = [
      ["Low", 0.3],
      ["Mod", 0.6],
      ["High", 1],
    ];
    for (const [city, expectedSky] of tiers) {
      await act(async () => {
        await result.current.searchCity(city);
      });
      expect(onSkyTarget).toHaveBeenLastCalledWith(expectedSky);
    }
  });
});
