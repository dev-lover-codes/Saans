import type { HouseholdType } from "@/lib/schemas/domain";

/** Schedule profile defining fixed and shiftable outdoor hours for a household. */
export interface HouseholdProfile {
  readonly id: HouseholdType;
  readonly label: string;
  readonly summary: string;
  /** Hour indices (0–23) representing fixed outdoor time (e.g. morning commute). */
  readonly fixedOutdoorHours: readonly number[];
  /** Flexible outdoor hour index (0–23) that can be shifted to a cleaner hour. */
  readonly shiftableOutdoorHour: number;
}

/** Routine definitions for supported households. */
export const HOUSEHOLDS: Record<HouseholdType, HouseholdProfile> = {
  default: {
    id: "default",
    label: "Standard day (2h outside)",
    summary: "Morning commute at 8am and evening walk at 5pm.",
    fixedOutdoorHours: [8],
    shiftableOutdoorHour: 17,
  },
  "school-family": {
    id: "school-family",
    label: "School family (3h outside)",
    summary:
      "Morning school run (7–8am), afternoon pickup (3pm) and outdoor play.",
    fixedOutdoorHours: [7, 15],
    shiftableOutdoorHour: 16,
  },
  "elderly-at-home": {
    id: "elderly-at-home",
    label: "Elderly at home (1h outside)",
    summary: "Mostly indoors with one flexible daily walk at 9am.",
    fixedOutdoorHours: [],
    shiftableOutdoorHour: 9,
  },
  "outdoor-worker": {
    id: "outdoor-worker",
    label: "Outdoor worker (4h outside)",
    summary: "Three fixed outdoor work hours plus one flexible errand hour.",
    fixedOutdoorHours: [8, 9, 16],
    shiftableOutdoorHour: 17,
  },
};

/** Returns the profile for a household type, falling back to `default`. */
export function getHouseholdProfile(
  household: HouseholdType = "default"
): HouseholdProfile {
  return HOUSEHOLDS[household];
}
