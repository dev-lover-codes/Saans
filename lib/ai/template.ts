import "server-only";
import {
  buildPlaceholderValues,
  fillPlaceholders,
} from "@/lib/ai/placeholders";
import type { HouseholdType, SwapResult } from "@/lib/schemas/domain";

const HOUSEHOLD_PHRASE: Record<HouseholdType, string> = {
  default: "your daily routine",
  "school-family": "a school-day family routine",
  "elderly-at-home": "someone spending most of the day indoors",
  "outdoor-worker": "an outdoor work routine",
};

/** Input options for {@link buildTemplateText}. */
export interface TemplateExplainInput {
  readonly swaps: readonly SwapResult[];
  readonly place: string;
  readonly pm24: readonly number[];
  readonly household?: HouseholdType;
  readonly startHour?: number;
}

/**
 * Built-in deterministic explanation builder used whenever AI_MODE !== "live",
 * no API key is configured, or AI output fails safety validation.
 */
export function buildTemplateText({
  swaps,
  place,
  pm24,
  household = "default",
  startHour = 0,
}: TemplateExplainInput): string {
  const values = buildPlaceholderValues(swaps, pm24, startHour);
  const routine = HOUSEHOLD_PHRASE[household];
  const safePlace = place.replace(/[^\p{L}\s.,'-]/gu, "").trim() || "your city";

  const template = [
    `Over the next day in ${safePlace}, average PM2.5 is around {{AVG_PM}}.`,
    `For ${routine}, the cleanest two-hour stretch outside looks like {{BEST_WINDOW}}.`,
    `Moving your flexible walk to a cleaner hour could save {{SAVE_WALK}}, and closing windows during the worst peak saves about {{SAVE_CLOSE}}.`,
    `Running an indoor purifier all day cuts exposure by {{SAVE_PURIFIER}}, while a fitted N95-style mask outdoors saves {{SAVE_MASK}}.`,
    `Each swap is estimated on its own with a ±25% range so nothing is double counted.`,
    `Education only. Not medical advice.`,
  ].join(" ");

  return fillPlaceholders(template, values);
}
