import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAirData } from "@/hooks/useAirData";
import { SAMPLE_PM24 } from "@/lib/model/constants";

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
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              place: "Delhi",
              country: "India",
              lat: 28.65,
              lon: 77.23,
              startHour: 0,
              pm24: [...SAMPLE_PM24],
              source: "open-meteo",
              fetchedAt: "2026-11-28T00:00:00.000Z",
            }),
            { status: 200 }
          )
      )
    );

    const { result } = renderHook(() => useAirData(onSkyTarget));

    await waitFor(() => expect(result.current.air.source).toBe("Live"));
    expect(result.current.air.place).toBe("Delhi, India");
    expect(onSkyTarget).toHaveBeenCalled();

    act(() => {
      result.current.setHousehold("school-family");
    });
    expect(result.current.household).toBe("school-family");
  });

  it("handles 404, 429, 400, schema mismatch, empty input, and network failure gracefully", async () => {
    const onSkyTarget = vi.fn();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "CITY_NOT_FOUND" }), {
          status: 404,
        })
      )
      .mockResolvedValueOnce(new Response("{}", { status: 429 }))
      .mockResolvedValueOnce(new Response("{}", { status: 400 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ invalid: true }), { status: 200 })
      )
      .mockRejectedValueOnce(new Error("offline"));

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAirData(onSkyTarget));

    await waitFor(() =>
      expect(result.current.air.statusMessage).toContain("not find that city")
    );
    expect(result.current.air.source).toBe("Sample");

    await act(async () => {
      await result.current.searchCity("x");
    });
    expect(result.current.air.statusMessage).toContain("at least 2 letters");

    await act(async () => {
      await result.current.searchCity("Mumbai");
    });
    expect(result.current.air.statusMessage).toContain("Too many requests");

    await act(async () => {
      await result.current.searchCity("Mumbai");
    });
    expect(result.current.air.statusMessage).toContain("letters, spaces");

    await act(async () => {
      await result.current.searchCity("Mumbai");
    });
    expect(result.current.air.statusMessage).toContain("unexpected air data");

    await act(async () => {
      await result.current.searchCity("Mumbai");
    });
    expect(result.current.air.statusMessage).toContain("not reachable");
  });
});
