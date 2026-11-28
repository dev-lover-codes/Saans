import { describe, expect, it } from "vitest";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import { ModelError } from "@/lib/model/errors";
import {
  bandFor,
  bestWindow,
  formatHourLabel,
  peakHours,
} from "@/lib/model/windows";

describe("bestWindow and peakHours", () => {
  it("picks the lowest-mean contiguous window", () => {
    const pm = Array.from({ length: 24 }, (_, i) =>
      i >= 10 && i <= 12 ? 15 : 150
    );
    const w1 = bestWindow(pm, 1);
    const w3 = bestWindow(pm, 3);
    expect(w1.start).toBe(10);
    expect(w1.mean).toBe(15);
    expect(w3.start).toBe(10);
    expect(w3.mean).toBe(15);
  });

  it("picks the highest-mean 4-hour peak window", () => {
    const pk = peakHours(SAMPLE_PM24, 4);
    expect(pk.start).toBe(18);
    expect(pk.mean).toBeCloseTo((172 + 188 + 180 + 160) / 4);
  });

  it("throws ModelError on invalid length or window size", () => {
    expect(() => bestWindow([1, 2, 3], 1)).toThrow(ModelError);
    expect(() => bestWindow(SAMPLE_PM24, 0)).toThrow(ModelError);
    expect(() => bestWindow(SAMPLE_PM24, 25)).toThrow(ModelError);
    expect(() => peakHours(SAMPLE_PM24, 0)).toThrow(ModelError);
  });
});

describe("bandFor and formatHourLabel", () => {
  it("maps PM2.5 values to the expected bands", () => {
    expect(bandFor(0).id).toBe("good");
    expect(bandFor(30).id).toBe("good");
    expect(bandFor(31).id).toBe("fair");
    expect(bandFor(60).id).toBe("fair");
    expect(bandFor(61).id).toBe("poor");
    expect(bandFor(120).id).toBe("poor");
    expect(bandFor(121).id).toBe("severe");
  });

  it("formats 24-hour integers including wrap-around", () => {
    expect(formatHourLabel(0)).toBe("12am");
    expect(formatHourLabel(12)).toBe("12pm");
    expect(formatHourLabel(17)).toBe("5pm");
    expect(formatHourLabel(25)).toBe("1am");
  });
});
