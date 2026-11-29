import "server-only";
import type { GroundStation } from "@/lib/schemas/air";
import {
  OpenAqLatestSchema,
  OpenAqLocationsSchema,
} from "@/lib/schemas/openaq";
import { getServerEnv } from "@/lib/server/env";
import { withAbortTimeout } from "@/lib/shared/fetchWithTimeout";

const OPENAQ_TIMEOUT_MS = 3000;
const ROUND_ONE_DECIMAL = 10;
const METERS_PER_KM = 1000;

/** Builds the OpenAQ v3 locations lookup URL for a coordinate pair. */
export function buildOpenAqLocationsUrl(lat: number, lon: number): string {
  const url = new URL("https://api.openaq.org/v3/locations");
  const coords = `${lat},${lon}`;
  url.searchParams.set("coordinates", coords);
  url.searchParams.set("radius", "25000");
  url.searchParams.set("parameters_id", "2");
  url.searchParams.set("limit", "1");
  return url.toString();
}

/** Builds the OpenAQ v3 latest readings URL for a monitoring station ID. */
export function buildOpenAqLatestUrl(stationId: number): string {
  return `https://api.openaq.org/v3/locations/${encodeURIComponent(String(stationId))}/latest`;
}

async function fetchLatestSensorValue(
  apiKey: string,
  stationId: number,
  pm25SensorId: number | undefined,
  signal: AbortSignal
): Promise<number | null> {
  const latestRes = await fetch(buildOpenAqLatestUrl(stationId), {
    headers: { "X-API-Key": apiKey },
    signal,
    next: { revalidate: 900 },
  });
  if (!latestRes.ok) return null;

  const latestParsed = OpenAqLatestSchema.safeParse(await latestRes.json());
  if (!latestParsed.success) return null;

  const reading = pm25SensorId
    ? latestParsed.data.results.find((r) => r.sensorsId === pm25SensorId)
    : latestParsed.data.results[0];
  return reading ? reading.value : null;
}

async function fetchNearestStationMeta(
  apiKey: string,
  lat: number,
  lon: number,
  signal: AbortSignal
) {
  const locRes = await fetch(buildOpenAqLocationsUrl(lat, lon), {
    headers: { "X-API-Key": apiKey },
    signal,
    next: { revalidate: 900 },
  });
  if (!locRes.ok) return null;

  const locParsed = OpenAqLocationsSchema.safeParse(await locRes.json());
  return locParsed.success ? (locParsed.data.results[0] ?? null) : null;
}

/**
 * Fetches the nearest OpenAQ v3 PM2.5 ground station reading when `OPENAQ_API_KEY` is configured.
 * Silently returns `null` if the key is absent, the call times out, or validation fails.
 */
export async function fetchGroundStation(
  lat: number,
  lon: number
): Promise<GroundStation | null> {
  const { OPENAQ_API_KEY: apiKey } = getServerEnv();
  if (!apiKey) return null;

  try {
    return await withAbortTimeout(OPENAQ_TIMEOUT_MS, async (signal) => {
      const station = await fetchNearestStationMeta(apiKey, lat, lon, signal);
      if (!station) return null;

      const pm25Sensor = station.sensors?.find(
        (sensor) => sensor.parameter.name.toLowerCase() === "pm25"
      );
      const value = await fetchLatestSensorValue(
        apiKey,
        station.id,
        pm25Sensor?.id,
        signal
      );
      if (value === null) return null;

      return {
        value: Math.round(value * ROUND_ONE_DECIMAL) / ROUND_ONE_DECIMAL,
        distanceKm:
          Math.round(
            ((station.distance ?? 0) / METERS_PER_KM) * ROUND_ONE_DECIMAL
          ) / ROUND_ONE_DECIMAL,
        name: station.name ?? "Nearest station",
      };
    });
  } catch {
    return null;
  }
}
