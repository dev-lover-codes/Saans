import { describe, expect, it } from "vitest";
import {
  impactForSwap,
  PLAYBOOK_TIPS,
  PlaybookTipSchema,
} from "@/lib/content/tips";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import { computeSwaps } from "@/lib/model/swaps";

describe("playbook tips and impact tiers", () => {
  it("validates every built-in tip against PlaybookTipSchema", () => {
    expect(PLAYBOOK_TIPS.length).toBeGreaterThanOrEqual(8);
    for (const tip of PLAYBOOK_TIPS) {
      expect(PlaybookTipSchema.safeParse(tip).success).toBe(true);
    }
  });

  it("derives small/medium/large impact tiers from model-computed swaps", () => {
    const { swaps } = computeSwaps(SAMPLE_PM24, "default", 0);
    for (const swap of swaps) {
      const tier = impactForSwap(swaps, swap.id);
      expect(["small", "medium", "large"]).toContain(tier);
    }
    expect(impactForSwap([], "shiftWalk")).toBe("small");
  });
});
