import { z } from "zod";

/** Upstream Open-Meteo geocoding result item. */
export const GeocodeItemSchema = z.object({
  name: z.string().min(1).max(200),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  country: z.string().max(200).optional(),
  admin1: z.string().max(200).optional(),
  timezone: z.string().max(200).optional(),
});

/** Validated Open-Meteo geocoding result type. */
export type GeocodeItem = z.infer<typeof GeocodeItemSchema>;

/** Upstream Open-Meteo geocoding envelope response schema. */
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

/** Validated Open-Meteo hourly PM2.5 response type. */
export type OpenMeteoAirResponse = z.infer<typeof OpenMeteoAirSchema>;
