import { z } from "zod";

/** Strictly validated 24-hour PM2.5 array (µg/m³, 0–1000). */
export const Pm24Schema = z
  .array(z.number().finite().min(0).max(1000))
  .length(24);

export type Pm24 = z.infer<typeof Pm24Schema>;

/** Supported household routine profiles. */
export const HouseholdSchema = z.enum([
  "school-family",
  "elderly-at-home",
  "outdoor-worker",
  "default",
]);

export type HouseholdType = z.infer<typeof HouseholdSchema>;

/** Identifiers for the four independent breath-budget swaps. */
export const SwapIdSchema = z.enum([
  "shiftWalk",
  "closeAtPeak",
  "purifier",
  "mask",
]);

export type SwapId = z.infer<typeof SwapIdSchema>;

/** Output shape for a single swap calculation. */
export const SwapResultSchema = z.strictObject({
  id: SwapIdSchema,
  title: z.string().min(1).max(80),
  description: z.string().min(1).max(200),
  why: z.string().min(1).max(200).optional(),
  savedMicrograms: z.number().finite().min(0),
  low: z.number().int().min(0),
  high: z.number().int().min(0),
});

export type SwapResult = z.infer<typeof SwapResultSchema>;
