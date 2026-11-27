import { z } from "zod";
import { HouseholdSchema, type HouseholdType } from "@/lib/schemas/domain";

const STORAGE_KEY = "saans.prefs.v1";

const PrefsSchema = z
  .object({
    city: z.string().trim().min(2).max(60).optional(),
    household: HouseholdSchema.default("default"),
  })
  .strict();

export type UserPrefs = z.infer<typeof PrefsSchema>;

const DEFAULT_PREFS: UserPrefs = { household: "default" };

/**
 * Safely reads non-sensitive preferences (last city, household type) from localStorage.
 */
export function loadPrefs(): UserPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = PrefsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

/**
 * Safely persists non-sensitive preferences to localStorage.
 */
export function savePrefs(prefs: {
  city?: string;
  household: HouseholdType;
}): void {
  if (typeof window === "undefined") return;
  try {
    const validated = PrefsSchema.safeParse(prefs);
    if (!validated.success) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(validated.data));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
