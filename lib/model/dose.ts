import {
  MASK_LEAK,
  RATE_REST,
  RATE_WALK,
  RATIO_CLOSED,
  RATIO_OPEN,
  RATIO_PURIFIER,
} from "@/lib/model/constants";
import { assertValidPm24, ModelError } from "@/lib/model/errors";
import { getHouseholdProfile } from "@/lib/model/household";
import type { HouseholdType } from "@/lib/schemas/domain";

/** Full 24-hour routine & mitigation flags passed into {@link dayDose}. */
export interface DayPlan {
  readonly pm24: readonly number[];
  /** Fixed outdoor hour indices (0–23). */
  readonly fixedOutdoorHours: readonly number[];
  /** Flexible outdoor hour index (0–23). */
  readonly shiftableOutdoorHour: number;
  /** Start index (0–23) for peak window closure. */
  readonly peakFrom: number;
  /** Exclusive end index (0–24) for peak window closure. */
  readonly peakTo: number;
  readonly closePeak: boolean;
  readonly purifier: boolean;
  readonly mask: boolean;
}

/**
 * Computes inhaled PM2.5 dose in micrograms for a single interval.
 *
 * dose = pm * rate * hours * ratio
 */
export function dose(
  pm: number,
  rate: number,
  hours: number,
  ratio: number
): number {
  if (
    !Number.isFinite(pm) ||
    !Number.isFinite(rate) ||
    !Number.isFinite(hours) ||
    !Number.isFinite(ratio) ||
    pm < 0 ||
    rate < 0 ||
    hours < 0 ||
    ratio < 0
  ) {
    throw new ModelError(
      "INVALID_DOSE_ARG",
      "All arguments to dose() must be finite non-negative numbers."
    );
  }
  return pm * rate * hours * ratio;
}

function indoorRatioFor(plan: DayPlan, hour: number): number {
  if (plan.purifier) return RATIO_PURIFIER;
  const isPeak = hour >= plan.peakFrom && hour < plan.peakTo;
  return plan.closePeak && isPeak ? RATIO_CLOSED : RATIO_OPEN;
}

/**
 * Computes total 24-hour PM2.5 dose (µg) for a given daily routine plan.
 */
export function dayDose(plan: DayPlan): number {
  assertValidPm24(plan.pm24);

  const outdoorSet = new Set<number>(plan.fixedOutdoorHours);
  outdoorSet.add(plan.shiftableOutdoorHour);

  const outdoorFactor = plan.mask ? MASK_LEAK : 1;
  let total = 0;

  for (let h = 0; h < 24; h++) {
    const pm = plan.pm24[h] ?? 0;
    if (outdoorSet.has(h)) {
      total += dose(pm, RATE_WALK, 1, outdoorFactor);
      continue;
    }
    total += dose(pm, RATE_REST, 1, indoorRatioFor(plan, h));
  }

  return total;
}

/**
 * Builds the baseline daily plan (no swaps applied) for a given 24-hour PM2.5 series
 * and household profile.
 */
export function baselinePlan(
  pm24: readonly number[],
  household: HouseholdType = "default"
): DayPlan {
  assertValidPm24(pm24);
  const profile = getHouseholdProfile(household);
  return {
    pm24,
    fixedOutdoorHours: profile.fixedOutdoorHours,
    shiftableOutdoorHour: profile.shiftableOutdoorHour,
    peakFrom: 0,
    peakTo: 0,
    closePeak: false,
    purifier: false,
    mask: false,
  };
}
