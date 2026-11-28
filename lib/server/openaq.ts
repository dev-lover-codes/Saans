import "server-only";
import {
  OpenAqLatestSchema,
  OpenAqLocationsSchema,
} from "@/lib/schemas/openaq";
import { getServerEnv } from "@/lib/server/env";

export interface GroundStation {
  readonly value: number;
  readonly distanceKm: number;
  readonly name: string;
}

const OPENAQ_TIMEOUT_MS = 3000;

async function fetchLatestSensorValue(
  apiKey: string,
  stationId: number,
  pm25SensorId: number | undefined,
  signal: AbortSignal
): Promise<number | null> {
  const latestUrl = `https://api.openaq.org/v3/locations/${stationId}/latest`;
  const latestRes = await fetch(latestUrl, {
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

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OPENAQ_TIMEOUT_MS);

  try {
    const locUrl =
      `https://api.openaq.org/v3/locations` +
      `?coordinates=${encodeURIComponent(`${lat},${lon}`)}&radius=25000&parameters_id=2&limit=1`;

    const locRes = await fetch(locUrl, {
      headers: { "X-API-Key": apiKey },
      signal: controller.signal,
      next: { revalidate: 900 },
    });
    if (!locRes.ok) return null;

    const locParsed = OpenAqLocationsSchema.safeParse(await locRes.json());
    const station = locParsed.success ? locParsed.data.results[0] : undefined;
    if (!station) return null;

    const pm25Sensor = station.sensors?.find(
      (s) => s.parameter.name.toLowerCase() === "pm25"
    );
    const value = await fetchLatestSensorValue(
      apiKey,
      station.id,
      pm25Sensor?.id,
      controller.signal
    );
    if (value === null) return null;

    return {
      value: Math.round(value * 10) / 10,
      distanceKm: Math.round(((station.distance ?? 0) / 1000) * 10) / 10,
      name: station.name ?? "Nearest station",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
