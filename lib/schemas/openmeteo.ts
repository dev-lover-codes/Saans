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

/** Upstream Open-Meteo geocoding result item. */
export const GeocodeItemSchema = z.object({
  name: z.string().min(1).max(200),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  country: z.string().max(200).optional(),
  admin1: z.string().max(200).optional(),
  timezone: z.string().max(200).optional(),
});

export type GeocodeItem = z.infer<typeof GeocodeItemSchema>;

export const OpenMeteoGeocodingSchema = z.object({
  results: z.array(GeocodeItemSchema).max(10).optional(),
});

/** Upstream Open-Meteo hourly air quality response. */
export const OpenMeteoAirSchema = z.object({
  utc_offset_seconds: z.number().finite().optional(),
  timezone: z.string().max(200).optional(),
  hourly: z.object({
    time: z.array(z.string().min(1).max(64)).min(24).max(200),
    pm2_5: z
      .array(z.number().finite().min(0).max(2000).nullable())
      .min(24)
      .max(200),
  }),
});

export type OpenMeteoAirResponse = z.infer<typeof OpenMeteoAirSchema>;

/** Upstream OpenAQ v3 locations response subset. */
export const OpenAqLocationsSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number().int().positive(),
        name: z.string().max(200).optional(),
        distance: z.number().finite().min(0).optional(),
        sensors: z
          .array(
            z.object({
              id: z.number().int().positive(),
              parameter: z.object({
                name: z.string().max(64),
              }),
            })
          )
          .max(50)
          .optional(),
      })
    )
    .max(20),
});

export const OpenAqLatestSchema = z.object({
  results: z
    .array(
      z.object({
        sensorsId: z.number().int().positive(),
        value: z.number().finite().min(0).max(2000),
      })
    )
    .max(50),
});
