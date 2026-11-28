import { z } from "zod";
import { CITY_NAME_MAX, CITY_NAME_MIN } from "@/lib/model/limits";

/** Strict validation for user-supplied city query parameter. */
export const CityQuerySchema = z
  .string()
  .trim()
  .min(CITY_NAME_MIN, `City name must be at least ${CITY_NAME_MIN} characters.`)
  .max(CITY_NAME_MAX, `City name must be ${CITY_NAME_MAX} characters or fewer.`)
  .regex(
    /^[\p{L}\s.'-]+$/u,
    "City name may only contain letters, spaces, dots, hyphens, and apostrophes."
  );
