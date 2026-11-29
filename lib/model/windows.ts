import { BANDS, type AirBand } from "@/lib/model/constants";
import { assertValidPm24, ModelError } from "@/lib/model/errors";

/** Start hour index and mean PM2.5 for a sliding multi-hour window. */
export interface WindowResult {
  readonly start: number;
  readonly mean: number;
}

/**
 * Formats an hour index (offset from midnight or startHour) into `12am`..`11pm`.
 */
export function formatHourLabel(hour: number): string {
  const normalized = ((Math.trunc(hour) % 24) + 24) % 24;
  const period = normalized >= 12 ? "pm" : "am";
  const h12 = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${h12}${period}`;
}

function sumSlice(
  pm24: readonly number[],
  start: number,
  lengthHours: number
): number {
  let sum = 0;
  for (let offset = 0; offset < lengthHours; offset++) {
    sum += pm24[start + offset] ?? 0;
  }
  return sum;
}

function findExtremeWindow(
  pm24: readonly number[],
  lengthHours: number,
  pickMode: "min" | "max"
): WindowResult {
  assertValidPm24(pm24);
  if (!Number.isInteger(lengthHours) || lengthHours < 1 || lengthHours > 24) {
    throw new ModelError(
      "INVALID_WINDOW_LENGTH",
      `Window length must be an integer between 1 and 24, got ${lengthHours}.`
    );
  }

  let selectedStart = 0;
  let selectedSum = pickMode === "min" ? Number.POSITIVE_INFINITY : -1;

  for (let start = 0; start <= 24 - lengthHours; start++) {
    const sum = sumSlice(pm24, start, lengthHours);
    const isBetter = pickMode === "min" ? sum < selectedSum : sum > selectedSum;
    if (isBetter) {
      selectedSum = sum;
      selectedStart = start;
    }
  }

  return { start: selectedStart, mean: selectedSum / lengthHours };
}

/**
 * Finds the contiguous window of `lengthHours` with the lowest mean PM2.5.
 */
export function bestWindow(
  pm24: readonly number[],
  lengthHours: number
): WindowResult {
  return findExtremeWindow(pm24, lengthHours, "min");
}

/**
 * Finds the contiguous window of `lengthHours` (default 4) with the highest mean PM2.5.
 */
export function peakHours(
  pm24: readonly number[],
  lengthHours = 4
): WindowResult {
  return findExtremeWindow(pm24, lengthHours, "max");
}

/**
 * Maps a PM2.5 value (µg/m³) to its display band (Good, Fair, Poor, Severe).
 */
export function bandFor(value: number): AirBand {
  for (const band of BANDS) {
    if (value <= band.maxInclusive) {
      return band;
    }
  }
  return BANDS[3];
}
