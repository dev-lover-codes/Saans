import { describe, expect, it } from "vitest";
import { RANGE, SAMPLE_PM24 } from "@/lib/model/constants";
import { baselinePlan, dayDose } from "@/lib/model/dose";
import { computeSwaps, formatRange } from "@/lib/model/swaps";
import type { HouseholdType } from "@/lib/schemas/domain";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("computeSwaps", () => {
  it("returns 4 independent swaps on SAMPLE_PM24 with positive savings", () => {
    const res = computeSwaps(SAMPLE_PM24, "default", 0);
    expect(res.swaps).toHaveLength(4);
    expect(res.baselineDose).toBeGreaterThan(0);

    for (const s of res.swaps) {
      expect(s.savedMicrograms).toBeGreaterThanOrEqual(0);
      expect(s.low).toBe(
        Math.max(0, Math.round(s.savedMicrograms * (1 - RANGE)))
      );
      expect(s.high).toBe(Math.round(s.savedMicrograms * (1 + RANGE)));
    }
  });

  it("computes swap savings independently (no double counting)", () => {
    const res = computeSwaps(SAMPLE_PM24, "default", 0);
    const base = baselinePlan(SAMPLE_PM24, "default");
    const baseDose = dayDose(base);
    const purifierSwap = res.swaps.find((s) => s.id === "purifier");
    const maskSwap = res.swaps.find((s) => s.id === "mask");
    expect(purifierSwap).toBeDefined();
    expect(maskSwap).toBeDefined();
    if (!purifierSwap || !maskSwap) return;

    // Combined purifier + mask is less than or equal to sum? Actually they affect disjoint hours (indoor vs outdoor),
    // while shiftWalk + mask WOULD overlap. Verify shiftWalk + mask individually equal baseline - single-swap dose.
    const maskOnly = baseDose - dayDose({ ...base, mask: true });
    expect(maskSwap.savedMicrograms).toBeCloseTo(maskOnly);
    expect(purifierSwap.savedMicrograms).toBeCloseTo(
      baseDose - dayDose({ ...base, purifier: true })
    );
  });

  it("handles all-equal values and all-zero values cleanly", () => {
    const flat = Array.from({ length: 24 }, () => 80);
    const flatRes = computeSwaps(flat, "default", 0);
    const walkFlat = flatRes.swaps.find((s) => s.id === "shiftWalk");
    expect(walkFlat?.savedMicrograms).toBe(0);

    const zeros = Array.from({ length: 24 }, () => 0);
    const zeroRes = computeSwaps(zeros, "school-family", 6);
    for (const s of zeroRes.swaps) {
      expect(s.savedMicrograms).toBe(0);
      expect(s.low).toBe(0);
      expect(s.high).toBe(0);
    }
  });

  it("maintains non-negative savings and ±25% range across seeded random arrays", () => {
    const rng = mulberry32(20261127);
    const households: HouseholdType[] = [
      "default",
      "school-family",
      "elderly-at-home",
      "outdoor-worker",
    ];

    for (let trial = 0; trial < 40; trial++) {
      const pm = Array.from({ length: 24 }, () => Math.round(rng() * 350));
      const hh = households[trial % households.length] ?? "default";
      const res = computeSwaps(pm, hh, trial % 24);
      for (const s of res.swaps) {
        expect(s.savedMicrograms).toBeGreaterThanOrEqual(0);
        expect(s.low).toBeLessThanOrEqual(s.high);
        expect(s.low).toBe(Math.max(0, Math.round(s.savedMicrograms * 0.75)));
        expect(s.high).toBe(Math.round(s.savedMicrograms * 1.25));
      }
    }
  });

  it("formats range strings cleanly", () => {
    expect(formatRange(100)).toBe("75–125");
    expect(formatRange(-20)).toBe("0–0");
  });
});
