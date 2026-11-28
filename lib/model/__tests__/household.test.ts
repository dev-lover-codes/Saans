import { describe, expect, it } from "vitest";
import { getHouseholdProfile, HOUSEHOLDS } from "@/lib/model/household";
import { Pm24Schema, SwapResultSchema } from "@/lib/schemas/domain";

describe("households and domain schemas", () => {
  it("provides distinct outdoor profiles for all household types", () => {
    expect(Object.keys(HOUSEHOLDS)).toHaveLength(4);
    expect(
      getHouseholdProfile("elderly-at-home").fixedOutdoorHours
    ).toHaveLength(0);
    expect(
      getHouseholdProfile("outdoor-worker").fixedOutdoorHours.length
    ).toBeGreaterThan(getHouseholdProfile("default").fixedOutdoorHours.length);
  });

  it("validates Pm24Schema and SwapResultSchema strictly", () => {
    const validPm = Array.from({ length: 24 }, () => 50);
    expect(Pm24Schema.safeParse(validPm).success).toBe(true);
    expect(Pm24Schema.safeParse([50]).success).toBe(false);
    expect(Pm24Schema.safeParse([...validPm.slice(0, 23), 1001]).success).toBe(
      false
    );

    expect(
      SwapResultSchema.safeParse({
        id: "shiftWalk",
        title: "Shift the walk",
        description: "Move walk",
        savedMicrograms: 12.4,
        low: 9,
        high: 16,
      }).success
    ).toBe(true);

    expect(
      SwapResultSchema.safeParse({
        id: "shiftWalk",
        title: "Shift the walk",
        description: "Move walk",
        savedMicrograms: 12.4,
        low: 9,
        high: 16,
        extra: "rejected",
      }).success
    ).toBe(false);
  });
});
