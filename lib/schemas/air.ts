import { z } from "zod";
import { Pm24Schema } from "@/lib/schemas/domain";

/** Nearest OpenAQ v3 ground-station PM2.5 reading. */
export const GroundStationSchema = z.strictObject({
  value: z.number().finite().min(0).max(2000),
  distanceKm: z.number().finite().min(0).max(500),
  name: z.string().min(1).max(200),
});

/** Validated ground-station PM2.5 reading type. */
export type GroundStation = z.infer<typeof GroundStationSchema>;

/** Canonical JSON response returned by GET /api/air and parsed by hooks/useAirData. */
export const AirResponseSchema = z.strictObject({
  place: z.string().min(1).max(200),
  country: z.string().max(200),
  lat: z.number().finite().min(-90).max(90),
  lon: z.number().finite().min(-180).max(180),
  startHour: z.number().int().min(0).max(23),
  pm24: Pm24Schema,
  source: z.literal("open-meteo"),
  fetchedAt: z.string().min(1).max(64),
  groundStation: GroundStationSchema.optional(),
});

/** Validated `/api/air` JSON payload type. */
export type AirResponse = z.infer<typeof AirResponseSchema>;
