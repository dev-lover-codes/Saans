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

/**
 * Finds the contiguous window of `lengthHours` with the lowest mean PM2.5.
 */
export function bestWindow(
  pm24: readonly number[],
  lengthHours: number
): WindowResult {
  assertValidPm24(pm24);
  if (!Number.isInteger(lengthHours) || lengthHours < 1 || lengthHours > 24) {
    throw new ModelError(
      "INVALID_WINDOW_LENGTH",
      `Window length must be an integer between 1 and 24, got ${lengthHours}.`
    );
  }

  let bestStart = 0;
  let bestSum = Number.POSITIVE_INFINITY;

  for (let i = 0; i <= 24 - lengthHours; i++) {
    let sum = 0;
    for (let j = 0; j < lengthHours; j++) {
      sum += pm24[i + j] ?? 0;
    }
    if (sum < bestSum) {
      bestSum = sum;
      bestStart = i;
    }
  }

  return { start: bestStart, mean: bestSum / lengthHours };
}

/**
 * Finds the contiguous window of `lengthHours` (default 4) with the highest mean PM2.5.
 */
export function peakHours(
  pm24: readonly number[],
  lengthHours = 4
): WindowResult {
  assertValidPm24(pm24);
  if (!Number.isInteger(lengthHours) || lengthHours < 1 || lengthHours > 24) {
    throw new ModelError(
      "INVALID_WINDOW_LENGTH",
      `Peak window length must be an integer between 1 and 24, got ${lengthHours}.`
    );
  }

  let peakStart = 0;
  let peakSum = -1;

  for (let i = 0; i <= 24 - lengthHours; i++) {
    let sum = 0;
    for (let j = 0; j < lengthHours; j++) {
      sum += pm24[i + j] ?? 0;
    }
    if (sum > peakSum) {
      peakSum = sum;
      peakStart = i;
    }
  }

  return { start: peakStart, mean: peakSum / lengthHours };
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
