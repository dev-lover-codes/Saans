import { baselinePlan, dayDose } from "@/lib/model/dose";
import { assertValidPm24 } from "@/lib/model/errors";
import {
  cleanestAvailableHour,
  formatRange,
  makeSwapResult,
  type SwapContext,
} from "@/lib/model/swapHelpers";
import { formatHourLabel, peakHours } from "@/lib/model/windows";
import type { HouseholdType, SwapResult } from "@/lib/schemas/domain";

export { formatRange };

/** Combined baseline daily dose and four independent swap recommendations. */
export interface SwapsSummary {
  readonly baselineDose: number;
  readonly swaps: readonly SwapResult[];
}

const PEAK_WINDOW_HOURS = 4;

function shiftWalkSwap(ctx: SwapContext): SwapResult {
  const cleanHr = cleanestAvailableHour(
    ctx.pm24,
    ctx.base.fixedOutdoorHours,
    ctx.base.shiftableOutdoorHour
  );
  const oldPm = Math.round(ctx.pm24[ctx.base.shiftableOutdoorHour] ?? 0);
  const cleanPm = Math.round(ctx.pm24[cleanHr] ?? 0);
  const saved =
    ctx.baselineDose - dayDose({ ...ctx.base, shiftableOutdoorHour: cleanHr });
  const label = formatHourLabel(ctx.startHour + cleanHr);
  return makeSwapResult(
    "shiftWalk",
    {
      title: "Shift the walk",
      description: `Move your flexible outing to ${label}, the cleanest hour.`,
      why: `Why this works: ${label} is about ${cleanPm} µg/m³ instead of ${oldPm} µg/m³, saving ${formatRange(saved)} µg.`,
    },
    saved
  );
}

function closePeakSwap(ctx: SwapContext): SwapResult {
  const peak = peakHours(ctx.pm24, PEAK_WINDOW_HOURS);
  const peakTo = peak.start + PEAK_WINDOW_HOURS;
  const saved =
    ctx.baselineDose -
    dayDose({ ...ctx.base, closePeak: true, peakFrom: peak.start, peakTo });
  const range = `${formatHourLabel(ctx.startHour + peak.start)}–${formatHourLabel(ctx.startHour + peakTo)}`;
  return makeSwapResult(
    "closeAtPeak",
    {
      title: "Close up at the peak",
      description: `Keep windows shut ${range}.`,
      why: `Why this works: shutting windows during the ${Math.round(peak.mean)} µg/m³ peak cuts indoor smoke by ${formatRange(saved)} µg.`,
    },
    saved
  );
}

const SIMPLE_SWAPS = [
  {
    id: "purifier" as const,
    title: "Run a purifier",
    description: "Indoor air cleaner all day (lowers indoor share).",
    patch: { purifier: true },
    why: (saved: string) =>
      `Why this works: cleaning indoor air across resting hours removes ${saved} µg a day.`,
  },
  {
    id: "mask" as const,
    title: "Fitted mask outside",
    description: "Well-fitted N95-type mask for your outdoor trips.",
    patch: { mask: true },
    why: (saved: string) =>
      `Why this works: walking breathes twice as fast as resting; a fitted mask saves ${saved} µg outside.`,
  },
] as const;

/**
 * Computes four independent daily swaps, each compared against the baseline
 * on its own so savings are never double-counted.
 */
export function computeSwaps(
  pm24: readonly number[],
  household: HouseholdType = "default",
  startHour = 0
): SwapsSummary {
  assertValidPm24(pm24);
  const base = baselinePlan(pm24, household);
  const ctx: SwapContext = {
    pm24,
    base,
    baselineDose: dayDose(base),
    startHour,
  };
  const simple = SIMPLE_SWAPS.map((spec) => {
    const saved = ctx.baselineDose - dayDose({ ...base, ...spec.patch });
    return makeSwapResult(
      spec.id,
      {
        title: spec.title,
        description: spec.description,
        why: spec.why(formatRange(saved)),
      },
      saved
    );
  });
  return {
    baselineDose: ctx.baselineDose,
    swaps: [shiftWalkSwap(ctx), closePeakSwap(ctx), ...simple],
  };
}
