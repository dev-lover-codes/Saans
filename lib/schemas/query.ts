import { z } from "zod";

/** Strict validation for user-supplied city query parameter. */
export const CityQuerySchema = z
  .string()
  .trim()
  .min(2, "City name must be at least 2 characters.")
  .max(60, "City name must be 60 characters or fewer.")
  .regex(
    /^[\p{L}\s.'-]+$/u,
    "City name may only contain letters, spaces, dots, hyphens, and apostrophes."
  );
