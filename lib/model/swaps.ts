import { RANGE } from "@/lib/model/constants";
import { baselinePlan, dayDose } from "@/lib/model/dose";
import { assertValidPm24 } from "@/lib/model/errors";
import { formatHourLabel, peakHours } from "@/lib/model/windows";
import type { HouseholdType, SwapId, SwapResult } from "@/lib/schemas/domain";

/** Combined baseline daily dose and four independent swap recommendations. */
export interface SwapsSummary {
  readonly baselineDose: number;
  readonly swaps: readonly SwapResult[];
}

const PEAK_WINDOW_HOURS = 4;

/** Formats a microgram saving as a ±25% uncertainty range string (`lo–hi`). */
export function formatRange(savedMicrograms: number): string {
  const safe = Math.max(0, savedMicrograms);
  return `${Math.max(0, Math.round(safe * (1 - RANGE)))}–${Math.round(safe * (1 + RANGE))}`;
}

interface SwapBuildInput {
  readonly id: SwapId;
  readonly title: string;
  readonly description: string;
  readonly why: string;
  readonly saved: number;
}

function makeSwap({
  id,
  title,
  description,
  why,
  saved,
}: SwapBuildInput): SwapResult {
  const safe = Math.max(0, saved);
  return {
    id,
    title,
    description,
    why,
    savedMicrograms: safe,
    low: Math.max(0, Math.round(safe * (1 - RANGE))),
    high: Math.round(safe * (1 + RANGE)),
  };
}

function cleanestAvailableHour(
  pm24: readonly number[],
  fixedHours: readonly number[],
  currentHour: number
): number {
  const fixed = new Set(fixedHours);
  let best = currentHour;
  let bestPm = pm24[currentHour] ?? Number.POSITIVE_INFINITY;
  for (let h = 0; h < 24; h++) {
    if (fixed.has(h)) continue;
    const val = pm24[h] ?? Number.POSITIVE_INFINITY;
    if (val < bestPm) {
      bestPm = val;
      best = h;
    }
  }
  return best;
}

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
  const baselineDose = dayDose(base);
  const peak = peakHours(pm24, PEAK_WINDOW_HOURS);
  const cleanHr = cleanestAvailableHour(
    pm24,
    base.fixedOutdoorHours,
    base.shiftableOutdoorHour
  );

  const oldPm = Math.round(pm24[base.shiftableOutdoorHour] ?? 0);
  const cleanPm = Math.round(pm24[cleanHr] ?? 0);
  const walkSaved =
    baselineDose - dayDose({ ...base, shiftableOutdoorHour: cleanHr });
  const closeSaved =
    baselineDose -
    dayDose({
      ...base,
      closePeak: true,
      peakFrom: peak.start,
      peakTo: peak.start + PEAK_WINDOW_HOURS,
    });
  const purifierSaved = baselineDose - dayDose({ ...base, purifier: true });
  const maskSaved = baselineDose - dayDose({ ...base, mask: true });

  const walkLabel = formatHourLabel(startHour + cleanHr);
  const peakRange = `${formatHourLabel(startHour + peak.start)}–${formatHourLabel(startHour + peak.start + PEAK_WINDOW_HOURS)}`;

  return {
    baselineDose,
    swaps: [
      makeSwap({
        id: "shiftWalk",
        title: "Shift the walk",
        description: `Move your flexible outing to ${walkLabel}, the cleanest hour.`,
        why: `Why this works: ${walkLabel} is about ${cleanPm} µg/m³ instead of ${oldPm} µg/m³, saving ${formatRange(walkSaved)} µg.`,
        saved: walkSaved,
      }),
      makeSwap({
        id: "closeAtPeak",
        title: "Close up at the peak",
        description: `Keep windows shut ${peakRange}.`,
        why: `Why this works: shutting windows during the ${Math.round(peak.mean)} µg/m³ peak cuts indoor smoke by ${formatRange(closeSaved)} µg.`,
        saved: closeSaved,
      }),
      makeSwap({
        id: "purifier",
        title: "Run a purifier",
        description: "Indoor air cleaner all day (lowers indoor share).",
        why: `Why this works: cleaning indoor air across resting hours removes ${formatRange(purifierSaved)} µg a day.`,
        saved: purifierSaved,
      }),
      makeSwap({
        id: "mask",
        title: "Fitted mask outside",
        description: "Well-fitted N95-type mask for your outdoor trips.",
        why: `Why this works: walking breathes twice as fast as resting; a fitted mask saves ${formatRange(maskSaved)} µg outside.`,
        saved: maskSaved,
      }),
    ],
  };
}
