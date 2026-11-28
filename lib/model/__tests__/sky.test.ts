import { describe, expect, it } from "vitest";
import { skyTargetForPm } from "@/lib/model/sky";

const seriesOf = (val: number) => Array.from({ length: 24 }, () => val);

describe("skyTargetForPm", () => {
  it("maps average PM2.5 tiers across SKY_LEVELS and handles empty input", () => {
    expect(skyTargetForPm(seriesOf(90))).toBe(1);
    expect(skyTargetForPm(seriesOf(60))).toBe(0.6);
    expect(skyTargetForPm(seriesOf(25))).toBe(0.3);
    expect(skyTargetForPm(seriesOf(10))).toBe(0);
    expect(skyTargetForPm([])).toBe(0);
  });
});
