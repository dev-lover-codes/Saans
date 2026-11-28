import { z } from "zod";

/** Canonical machine-readable error codes returned by Saans JSON API routes. */
export const API_ERROR = {
  INVALID_CITY: "INVALID_CITY",
  CITY_NOT_FOUND: "CITY_NOT_FOUND",
  UPSTREAM_ERROR: "UPSTREAM_ERROR",
  INVALID_USER_AGENT: "INVALID_USER_AGENT",
  FORBIDDEN_ORIGIN: "FORBIDDEN_ORIGIN",
  UNSUPPORTED_MEDIA_TYPE: "UNSUPPORTED_MEDIA_TYPE",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  RATE_LIMITED: "RATE_LIMITED",
  INVALID_JSON: "INVALID_JSON",
  INVALID_INPUT: "INVALID_INPUT",
} as const;

/** Strict schema for JSON error responses from `/api/*` routes. */
export const ApiErrorSchema = z.strictObject({
  error: z.string().min(1).max(64),
});

/** Validated JSON error payload type from `/api/*`. */
export type ApiErrorResponse = z.infer<typeof ApiErrorSchema>;
