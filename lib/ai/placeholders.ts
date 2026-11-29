import "server-only";
import { bestWindow, formatHourLabel } from "@/lib/model/windows";
import type { SwapResult } from "@/lib/schemas/domain";

/** Ordered placeholder tokens required in any AI-generated explanation. */
export const REQUIRED_PLACEHOLDERS = [
  "{{SAVE_WALK}}",
  "{{SAVE_CLOSE}}",
  "{{SAVE_PURIFIER}}",
  "{{SAVE_MASK}}",
  "{{AVG_PM}}",
  "{{BEST_WINDOW}}",
] as const;

/** Union of required placeholder token strings. */
export type PlaceholderToken = (typeof REQUIRED_PLACEHOLDERS)[number];

/** Server-computed substitution map keyed by {@link PlaceholderToken}. */
export type PlaceholderValues = Record<PlaceholderToken, string>;

/**
 * Strips any HTML-like tags and angle brackets from untrusted AI output.
 */
export function stripHtml(text: string): string {
  return text.replace(/<[^<>]{1,200}>/g, "").replace(/[<>]/g, "");
}

/**
 * Validates that AI-generated template text:
 * 1. Contains every required placeholder at least once.
 * 2. Contains no unknown `{{...}}` tokens or unclosed braces.
 * 3. Contains no digits anywhere outside valid placeholders (prevents invented numbers).
 */
export function validatePlaceholders(text: string): boolean {
  if (!text || text.trim().length === 0) return false;
  if (/[<>]/.test(text)) return false;

  for (const token of REQUIRED_PLACEHOLDERS) {
    if (!text.includes(token)) return false;
  }

  let stripped = text;
  for (const token of REQUIRED_PLACEHOLDERS) {
    stripped = stripped.split(token).join("");
  }

  // Reject any leftover template braces (unknown {{...}} tokens or broken syntax)
  if (/\{\{|\}\}/.test(stripped)) return false;

  // Reject any digit (ASCII or Unicode) anywhere in the remaining text
  if (/\d|\p{N}/u.test(stripped)) return false;

  return true;
}

/**
 * Replaces every required placeholder in `text` with server-computed strings.
 */
export function fillPlaceholders(
  text: string,
  values: PlaceholderValues
): string {
  let output = text;
  for (const token of REQUIRED_PLACEHOLDERS) {
    output = output.split(token).join(values[token]);
  }
  return output;
}

function formatSwapRange(
  swaps: readonly SwapResult[],
  id: SwapResult["id"]
): string {
  const found = swaps.find((s) => s.id === id);
  if (!found) return "0–0";
  return `${found.low}–${found.high}`;
}

/**
 * Builds the server-computed placeholder dictionary from validated swaps and PM2.5 data.
 */
export function buildPlaceholderValues(
  swaps: readonly SwapResult[],
  pm24: readonly number[],
  startHour = 0
): PlaceholderValues {
  const avg = pm24.reduce((sum, v) => sum + v, 0) / (pm24.length || 1);
  const win = bestWindow(pm24, 2);
  const winStr = `${formatHourLabel(startHour + win.start)}–${formatHourLabel(startHour + win.start + 2)}`;

  return {
    "{{SAVE_WALK}}": `${formatSwapRange(swaps, "shiftWalk")} µg`,
    "{{SAVE_CLOSE}}": `${formatSwapRange(swaps, "closeAtPeak")} µg`,
    "{{SAVE_PURIFIER}}": `${formatSwapRange(swaps, "purifier")} µg`,
    "{{SAVE_MASK}}": `${formatSwapRange(swaps, "mask")} µg`,
    "{{AVG_PM}}": `${Math.round(avg)} µg/m³`,
    "{{BEST_WINDOW}}": winStr,
  };
}
