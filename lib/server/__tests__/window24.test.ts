import { describe, expect, it } from "vitest";
import { DataGapError, pickWindow24 } from "@/lib/server/window24";
import { makeHourlySeries } from "@/test/fixtures";

describe("pickWindow24", () => {
  it("selects 24 consecutive readings starting at current local hour", () => {
    const { times, pm2_5 } = makeHourlySeries(48);
    const nowMs = Date.UTC(2026, 10, 27, 5, 20, 0);
    const res = pickWindow24(times, pm2_5, 0, nowMs);
    expect(res.startHour).toBe(5);
    expect(res.pm24).toHaveLength(24);
    expect(res.pm24[0]).toBe(55);
  });

  it("fills up to 3 null gaps via neighbour average", () => {
    const { times, pm2_5 } = makeHourlySeries(48, [0, 3, 23]);
    const res = pickWindow24(times, pm2_5, 0, Date.UTC(2026, 10, 27, 0, 0, 0));
    expect(res.pm24[0]).toBe(51);
    expect(res.pm24[3]).toBe((52 + 54) / 2);
    expect(res.pm24[23]).toBe(72);
  });

  it("throws DataGapError on > 3 nulls, short series, and all-null slices, and handles non-ISO timestamps", () => {
    const gapped = makeHourlySeries(48, [1, 2, 3, 4]);
    expect(() =>
      pickWindow24(
        gapped.times,
        gapped.pm2_5,
        0,
        Date.UTC(2026, 10, 27, 0, 0, 0)
      )
    ).toThrow(DataGapError);

    expect(() => pickWindow24(["2026-11-27T00:00"], [10])).toThrow(
      DataGapError
    );

    const badTime = makeHourlySeries(48, [21, 22, 23]);
    badTime.times[0] = "invalid-iso";
    const res = pickWindow24(
      badTime.times,
      badTime.pm2_5,
      0,
      Date.UTC(2026, 10, 27, 0, 0, 0)
    );
    expect(res.startHour).toBe(0);
    expect(res.pm24[23]).toBe(70);

    const allNull = Array.from({ length: 24 }, () => null);
    expect(() =>
      pickWindow24(
        makeHourlySeries(24).times,
        allNull,
        0,
        Date.UTC(2026, 10, 27, 0, 0, 0)
      )
    ).toThrow(DataGapError);
  });
});
