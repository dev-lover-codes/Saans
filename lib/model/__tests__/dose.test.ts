import { describe, expect, it } from "vitest";
import {
  MASK_LEAK,
  RATE_REST,
  RATE_WALK,
  RATIO_CLOSED,
  RATIO_OPEN,
  RATIO_PURIFIER,
  SAMPLE_PM24,
} from "@/lib/model/constants";
import { baselinePlan, dayDose, dose } from "@/lib/model/dose";
import { ModelError } from "@/lib/model/errors";

describe("dose", () => {
  it("computes pm * rate * hours * ratio for known inputs", () => {
    expect(dose(100, RATE_WALK, 1, 1)).toBe(100);
    expect(dose(100, RATE_REST, 2, RATIO_OPEN)).toBeCloseTo(90);
    expect(dose(100, RATE_WALK, 1, MASK_LEAK)).toBeCloseTo(20);
  });

  it("returns 0 when PM2.5 or hours is 0", () => {
    expect(dose(0, RATE_WALK, 2, 1)).toBe(0);
    expect(dose(120, RATE_REST, 0, RATIO_OPEN)).toBe(0);
  });

  it("throws ModelError on negative or non-finite arguments", () => {
    expect(() => dose(-1, 1, 1, 1)).toThrow(ModelError);
    expect(() => dose(Number.NaN, 1, 1, 1)).toThrow(ModelError);
    expect(() => dose(10, Number.POSITIVE_INFINITY, 1, 1)).toThrow(ModelError);
  });
});

describe("dayDose and baselinePlan", () => {
  it("computes exact baseline dose for uniform PM2.5 = 100", () => {
    const pm = Array.from({ length: 24 }, () => 100);
    const plan = baselinePlan(pm, "default");
    // 2 outdoor hours * 100 * 1.0 + 22 indoor hours * 100 * 0.5 * 0.9
    const expected = 2 * 100 * RATE_WALK + 22 * 100 * RATE_REST * RATIO_OPEN;
    expect(dayDose(plan)).toBeCloseTo(expected);
  });

  it("returns 0 for an all-zero day", () => {
    const pm = Array.from({ length: 24 }, () => 0);
    expect(dayDose(baselinePlan(pm, "school-family"))).toBe(0);
  });

  it("lowers dose when purifier or closePeak is enabled", () => {
    const base = baselinePlan(SAMPLE_PM24, "default");
    const baseVal = dayDose(base);
    const closed = dayDose({
      ...base,
      closePeak: true,
      peakFrom: 18,
      peakTo: 22,
    });
    const purified = dayDose({ ...base, purifier: true });

    expect(closed).toBeLessThan(baseVal);
    expect(purified).toBeLessThan(closed);
    // Verify purifier ratio math vs open ratio
    const pm = Array.from({ length: 24 }, () => 100);
    const b100 = dayDose(baselinePlan(pm, "elderly-at-home"));
    const p100 = dayDose({
      ...baselinePlan(pm, "elderly-at-home"),
      purifier: true,
    });
    expect(b100 - p100).toBeCloseTo(
      23 * 100 * RATE_REST * (RATIO_OPEN - RATIO_PURIFIER)
    );
    expect(RATIO_CLOSED).toBeGreaterThan(RATIO_PURIFIER);
  });

  it("throws ModelError when pm24 length is not 24 or contains invalid values", () => {
    expect(() => baselinePlan([10, 20])).toThrow(ModelError);
    const bad = Array.from({ length: 24 }, () => 10);
    bad[5] = -5;
    expect(() => baselinePlan(bad)).toThrow(ModelError);
    bad[5] = Number.NaN;
    expect(() => dayDose({ ...baselinePlan(SAMPLE_PM24), pm24: bad })).toThrow(
      ModelError
    );
  });
});
