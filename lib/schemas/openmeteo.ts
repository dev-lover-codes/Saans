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
  name: z.string().min(1),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  country: z.string().optional(),
  admin1: z.string().optional(),
  timezone: z.string().optional(),
});

export type GeocodeItem = z.infer<typeof GeocodeItemSchema>;

export const OpenMeteoGeocodingSchema = z.object({
  results: z.array(GeocodeItemSchema).optional(),
});

/** Upstream Open-Meteo hourly air quality response. */
export const OpenMeteoAirSchema = z.object({
  utc_offset_seconds: z.number().finite().optional(),
  timezone: z.string().optional(),
  hourly: z.object({
    time: z.array(z.string().min(1)).min(24),
    pm2_5: z.array(z.number().finite().min(0).max(2000).nullable()).min(24),
  }),
});

export type OpenMeteoAirResponse = z.infer<typeof OpenMeteoAirSchema>;

const PollutantReadingSchema = z.object({
  concentration: z.number().finite().min(0),
  aqi: z.number().finite().min(0),
});

/** Upstream API Ninjas /v1/airquality response schema. */
export const ApiNinjasAirSchema = z.object({
  overall_aqi: z.number().finite().min(0),
  CO: PollutantReadingSchema.optional(),
  NO2: PollutantReadingSchema.optional(),
  O3: PollutantReadingSchema.optional(),
  SO2: PollutantReadingSchema.optional(),
  "PM2.5": PollutantReadingSchema.optional(),
  PM10: PollutantReadingSchema.optional(),
});

export type ApiNinjasAirResponse = z.infer<typeof ApiNinjasAirSchema>;

/** Upstream OpenAQ v3 locations response subset. */
export const OpenAqLocationsSchema = z.object({
  results: z.array(
    z.object({
      id: z.number().int().positive(),
      name: z.string().optional(),
      distance: z.number().finite().min(0).optional(),
      sensors: z
        .array(
          z.object({
            id: z.number().int().positive(),
            parameter: z.object({
              name: z.string(),
            }),
          })
        )
        .optional(),
    })
  ),
});

export const OpenAqLatestSchema = z.object({
  results: z.array(
    z.object({
      sensorsId: z.number().int().positive(),
      value: z.number().finite().min(0).max(2000),
    })
  ),
});

const WaqiValSchema = z.object({
  v: z.number().finite(),
});

/** Upstream WAQI /feed/geo:lat;lon response schema. */
export const WaqiFeedSchema = z.object({
  status: z.literal("ok"),
  data: z.object({
    aqi: z.union([z.number().finite().min(0), z.string()]),
    dominentpol: z.string().optional(),
    city: z.object({
      name: z.string().min(1),
      url: z.string().optional(),
    }),
    iaqi: z
      .object({
        pm25: WaqiValSchema.optional(),
        pm10: WaqiValSchema.optional(),
        no2: WaqiValSchema.optional(),
        o3: WaqiValSchema.optional(),
      })
      .optional(),
    time: z
      .object({
        iso: z.string().optional(),
        s: z.string().optional(),
      })
      .optional(),
    attributions: z
      .array(
        z.object({
          name: z.string().min(1),
          url: z.string().min(1),
        })
      )
      .optional(),
  }),
});

