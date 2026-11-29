import { RANGE } from "@/lib/model/constants";
import type { DayPlan } from "@/lib/model/dose";
import type { SwapId, SwapResult } from "@/lib/schemas/domain";

/** Shared baseline evaluation context passed into swap builder helpers. */
export interface SwapContext {
  readonly pm24: readonly number[];
  readonly base: DayPlan;
  readonly baselineDose: number;
  readonly startHour: number;
}

/** Text fields describing a single computed swap card. */
export interface SwapText {
  readonly title: string;
  readonly description: string;
  readonly why: string;
}

/** Formats a microgram saving as a ±25% uncertainty range string (`lo–hi`). */
export function formatRange(savedMicrograms: number): string {
  const safe = Math.max(0, savedMicrograms);
  return `${Math.max(0, Math.round(safe * (1 - RANGE)))}–${Math.round(safe * (1 + RANGE))}`;
}

/** Builds a schema-shaped {@link SwapResult} with ±25% uncertainty bounds. */
export function makeSwapResult(
  id: SwapId,
  text: SwapText,
  saved: number
): SwapResult {
  const safe = Math.max(0, saved);
  return {
    id,
    ...text,
    savedMicrograms: safe,
    low: Math.max(0, Math.round(safe * (1 - RANGE))),
    high: Math.round(safe * (1 + RANGE)),
  };
}

/** Finds the lowest-PM2.5 hour outside fixed routine hours. */
export function cleanestAvailableHour(
  pm24: readonly number[],
  fixedHours: readonly number[],
  fallbackHour: number
): number {
  const fixedSet = new Set(fixedHours);
  let best = fallbackHour;
  let bestPm = pm24[fallbackHour] ?? Number.POSITIVE_INFINITY;
  for (let hour = 0; hour < 24; hour++) {
    if (fixedSet.has(hour)) continue;
    const val = pm24[hour] ?? Number.POSITIVE_INFINITY;
    if (val < bestPm) {
      bestPm = val;
      best = hour;
    }
  }
  return best;
}
