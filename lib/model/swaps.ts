import { RANGE } from "@/lib/model/constants";
import { baselinePlan, dayDose } from "@/lib/model/dose";
import { assertValidPm24 } from "@/lib/model/errors";
import { formatHourLabel, peakHours } from "@/lib/model/windows";
import type { HouseholdType, SwapResult } from "@/lib/schemas/domain";

export interface SwapsSummary {
  readonly baselineDose: number;
  readonly swaps: readonly SwapResult[];
}

/**
 * Formats a microgram saving as a ±25% uncertainty range string (`lo–hi`).
 */
export function formatRange(savedMicrograms: number): string {
  const safe = Math.max(0, savedMicrograms);
  const low = Math.max(0, Math.round(safe * (1 - RANGE)));
  const high = Math.round(safe * (1 + RANGE));
  return `${low}–${high}`;
}

function toRange(savedMicrograms: number): { low: number; high: number } {
  const safe = Math.max(0, savedMicrograms);
  return {
    low: Math.max(0, Math.round(safe * (1 - RANGE))),
    high: Math.round(safe * (1 + RANGE)),
  };
}

function findCleanestAvailableHour(
  pm24: readonly number[],
  fixedOutdoorHours: readonly number[],
  currentHour: number
): number {
  const fixedSet = new Set(fixedOutdoorHours);
  let bestHour = currentHour;
  let bestPm = pm24[currentHour] ?? Number.POSITIVE_INFINITY;

  for (let h = 0; h < 24; h++) {
    if (fixedSet.has(h)) continue;
    const val = pm24[h] ?? Number.POSITIVE_INFINITY;
    if (val < bestPm) {
      bestPm = val;
      bestHour = h;
    }
  }

  return bestHour;
}

/**
 * Computes four independent daily swaps, each compared against the baseline on its own
 * so savings are never double-counted.
 *
 * @param pm24 24 hourly PM2.5 values (µg/m³)
 * @param household Household routine profile
 * @param startHour Clock hour (0–23) corresponding to index 0 of `pm24`
 */
export function computeSwaps(
  pm24: readonly number[],
  household: HouseholdType = "default",
  startHour = 0
): SwapsSummary {
  assertValidPm24(pm24);

  const base = baselinePlan(pm24, household);
  const baselineDose = dayDose(base);
  const peak = peakHours(pm24, 4);

  const cleanestHour = findCleanestAvailableHour(
    pm24,
    base.fixedOutdoorHours,
    base.shiftableOutdoorHour
  );

  const walkSaved = Math.max(
    0,
    baselineDose -
      dayDose({
        ...base,
        shiftableOutdoorHour: cleanestHour,
      })
  );

  const closeSaved = Math.max(
    0,
    baselineDose -
      dayDose({
        ...base,
        closePeak: true,
        peakFrom: peak.start,
        peakTo: peak.start + 4,
      })
  );

  const purifierSaved = Math.max(
    0,
    baselineDose -
      dayDose({
        ...base,
        purifier: true,
      })
  );

  const maskSaved = Math.max(
    0,
    baselineDose -
      dayDose({
        ...base,
        mask: true,
      })
  );

  const walkRange = toRange(walkSaved);
  const closeRange = toRange(closeSaved);
  const purifierRange = toRange(purifierSaved);
  const maskRange = toRange(maskSaved);

  const swaps: SwapResult[] = [
    {
      id: "shiftWalk",
      title: "Shift the walk",
      description: `Move your flexible outing to ${formatHourLabel(startHour + cleanestHour)}, the cleanest hour.`,
      savedMicrograms: walkSaved,
      low: walkRange.low,
      high: walkRange.high,
    },
    {
      id: "closeAtPeak",
      title: "Close up at the peak",
      description: `Keep windows shut ${formatHourLabel(startHour + peak.start)}–${formatHourLabel(startHour + peak.start + 4)}.`,
      savedMicrograms: closeSaved,
      low: closeRange.low,
      high: closeRange.high,
    },
    {
      id: "purifier",
      title: "Run a purifier",
      description: "Indoor air cleaner all day (lowers indoor share).",
      savedMicrograms: purifierSaved,
      low: purifierRange.low,
      high: purifierRange.high,
    },
    {
      id: "mask",
      title: "Fitted mask outside",
      description: "Well-fitted N95-type mask for your outdoor trips.",
      savedMicrograms: maskSaved,
      low: maskRange.low,
      high: maskRange.high,
    },
  ];

  return { baselineDose, swaps };
}
