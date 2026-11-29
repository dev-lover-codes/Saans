import "server-only";
import { AppError } from "@/lib/shared/errors";

/** Error codes thrown when a 24-hour PM2.5 series is missing or incomplete. */
export type DataGapErrorCode =
  "TOO_MANY_GAPS" | "NO_VALID_DATA" | "SHORT_SERIES";

/** Typed error thrown when hourly PM2.5 data has too many missing entries. */
export class DataGapError extends AppError<DataGapErrorCode> {}

/** Normalized 24-hour PM2.5 slice and local start hour returned by {@link pickWindow24}. */
export interface Window24Result {
  readonly startHour: number;
  readonly pm24: number[];
}

function toLocalHourIso(nowMs: number, utcOffsetSeconds: number): string {
  const local = new Date(nowMs + utcOffsetSeconds * 1000);
  const yyyy = local.getUTCFullYear();
  const mm = String(local.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(local.getUTCDate()).padStart(2, "0");
  const hh = String(local.getUTCHours()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hh}:00`;
}

function extractHourFromIso(iso: string): number {
  const match = /T(\d{2}):/.exec(iso);
  if (match && match[1]) {
    const parsedHour = Number.parseInt(match[1], 10);
    if (Number.isInteger(parsedHour) && parsedHour >= 0 && parsedHour <= 23) {
      return parsedHour;
    }
  }
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getHours();
}

function nearestValue(
  slice: readonly (number | null)[],
  startIndex: number,
  step: -1 | 1
): number | null {
  for (let i = startIndex + step; i >= 0 && i < slice.length; i += step) {
    const candidate = slice[i];
    if (candidate !== null && candidate !== undefined) {
      return candidate;
    }
  }
  return null;
}

function interpolateGap(
  slice: readonly (number | null)[],
  idx: number
): number {
  const prev = nearestValue(slice, idx, -1);
  const next = nearestValue(slice, idx, 1);
  if (prev !== null && next !== null) return (prev + next) / 2;
  if (prev !== null) return prev;
  if (next !== null) return next;
  throw new DataGapError("NO_VALID_DATA", "No valid PM2.5 readings found.");
}

function fillSmallGaps(slice: readonly (number | null)[]): number[] {
  const nullCount = slice.filter((val) => val === null).length;
  if (nullCount > 3) {
    throw new DataGapError(
      "TOO_MANY_GAPS",
      `Too many missing PM2.5 hours (${nullCount} > 3).`
    );
  }
  return slice.map((val, idx) =>
    val === null ? interpolateGap(slice, idx) : val
  );
}

function findStartIndex(
  times: readonly string[],
  len: number,
  targetIso: string
): number {
  const maxStart = len - 24;
  for (let idx = 0; idx <= maxStart; idx++) {
    const timestamp = times[idx];
    if (timestamp && timestamp >= targetIso) return idx;
  }
  return maxStart;
}

/**
 * Selects 24 consecutive hourly PM2.5 readings starting from the location's current local hour.
 * Interpolates up to 3 null gaps via neighbour average; throws DataGapError otherwise.
 */
export function pickWindow24(
  times: readonly string[],
  values: readonly (number | null)[],
  utcOffsetSeconds = 0,
  nowMs = Date.now()
): Window24Result {
  const len = Math.min(times.length, values.length);
  if (len < 24) {
    throw new DataGapError(
      "SHORT_SERIES",
      `Expected at least 24 hourly readings, got ${len}.`
    );
  }

  const startIdx = findStartIndex(
    times,
    len,
    toLocalHourIso(nowMs, utcOffsetSeconds)
  );
  const pm24 = fillSmallGaps(values.slice(startIdx, startIdx + 24));
  return {
    startHour: extractHourFromIso(times[startIdx] ?? ""),
    pm24,
  };
}
