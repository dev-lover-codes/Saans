import { z } from "zod";
import { HouseholdSchema, Pm24Schema } from "@/lib/schemas/domain";

/** Strict request payload accepted by `POST /api/explain`. */
export const ExplainRequestSchema = z.strictObject({
  place: z.string().trim().min(2).max(80),
  household: HouseholdSchema,
  pm24: Pm24Schema,
  startHour: z.number().int().min(0).max(23).optional(),
});

/** Validated request payload type for `POST /api/explain`. */
export type ExplainRequest = z.infer<typeof ExplainRequestSchema>;

/** Strict response payload returned by `POST /api/explain`. */
export const ExplainResponseSchema = z.strictObject({
  text: z.string().min(1).max(2500),
  usedAI: z.boolean(),
});

/** Validated response payload type from `POST /api/explain`. */
export type ExplainResponse = z.infer<typeof ExplainResponseSchema>;
