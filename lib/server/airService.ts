import "server-only";
import { fetchGroundStation } from "@/lib/server/openaq";
import { fetchPm25, geocodeCity } from "@/lib/server/openmeteo";
import { pickWindow24 } from "@/lib/server/window24";
import { AirResponseSchema, type AirResponse } from "@/lib/schemas/air";

/**
 * Resolves a validated city name, fetches 24h PM2.5 forecast from Open-Meteo
 * plus optional OpenAQ ground-station reading, and returns a schema-validated payload.
 */
export async function buildAirResponse(city: string): Promise<AirResponse> {
  const geo = await geocodeCity(city);

  const [airResult, groundResult] = await Promise.allSettled([
    fetchPm25(geo.latitude, geo.longitude),
    fetchGroundStation(geo.latitude, geo.longitude),
  ]);

  if (airResult.status === "rejected") {
    throw airResult.reason;
  }

  const air = airResult.value;
  const { startHour, pm24 } = pickWindow24(
    air.hourly.time,
    air.hourly.pm2_5,
    air.utc_offset_seconds ?? 0
  );

  const groundStation =
    groundResult.status === "fulfilled" && groundResult.value
      ? groundResult.value
      : undefined;

  return AirResponseSchema.parse({
    place: geo.name,
    country: geo.country ?? "",
    lat: geo.latitude,
    lon: geo.longitude,
    startHour,
    pm24,
    source: "open-meteo",
    fetchedAt: new Date().toISOString(),
    ...(groundStation ? { groundStation } : {}),
  });
}
