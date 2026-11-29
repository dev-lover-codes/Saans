import "server-only";
/** Typed error thrown when hourly PM2.5 data has too many missing entries. */
export class DataGapError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "DataGapError";
    this.code = code;
  }
}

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

function fillSmallGaps(slice: readonly (number | null)[]): number[] {
  const nullCount = slice.filter((val) => val === null).length;
  if (nullCount > 3) {
    throw new DataGapError(
      "TOO_MANY_GAPS",
      `Too many missing PM2.5 hours (${nullCount} > 3).`
    );
  }

  return slice.map((val, idx) => {
    if (val !== null) return val;

    let prev: number | null = null;
    for (let prevIdx = idx - 1; prevIdx >= 0; prevIdx--) {
      const candidate = slice[prevIdx];
      if (candidate !== null && candidate !== undefined) {
        prev = candidate;
        break;
      }
    }

    let next: number | null = null;
    for (let nextIdx = idx + 1; nextIdx < slice.length; nextIdx++) {
      const candidate = slice[nextIdx];
      if (candidate !== null && candidate !== undefined) {
        next = candidate;
        break;
      }
    }

    if (prev !== null && next !== null) return (prev + next) / 2;
    if (prev !== null) return prev;
    if (next !== null) return next;
    throw new DataGapError("NO_VALID_DATA", "No valid PM2.5 readings found.");
  });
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

  const targetIso = toLocalHourIso(nowMs, utcOffsetSeconds);
  let startIdx = 0;
  let found = false;
  for (let i = 0; i <= len - 24; i++) {
    const t = times[i];
    if (t && t >= targetIso) {
      startIdx = i;
      found = true;
      break;
    }
  }
  if (!found) {
    startIdx = len - 24;
  }

  const slice = values.slice(startIdx, startIdx + 24);
  const pm24 = fillSmallGaps(slice);
  const startIso = times[startIdx] ?? "";
  return {
    startHour: extractHourFromIso(startIso),
    pm24,
  };
}
