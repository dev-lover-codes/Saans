import { ApiNinjasAirSchema } from "@/lib/schemas/openmeteo";

export interface LiveAqiReading {
  readonly overallAqi: number;
  readonly pm25: number | null;
  readonly pm10: number | null;
  readonly no2: number | null;
  readonly o3: number | null;
  readonly source: "api-ninjas";
}

const API_NINJAS_TIMEOUT_MS = 3000;

/**
 * Optional live current-AQI snapshot via API Ninjas (`/v1/airquality?lat=...&lon=...`).
 * Runs only when `API_NINJAS_API_KEY` is configured on the server; silently returns `null`
 * if missing or on any error so it never blocks the primary Open-Meteo forecast.
 */
export async function fetchApiNinjasAir(
  lat: number,
  lon: number
): Promise<LiveAqiReading | null> {
  const apiKey = process.env.API_NINJAS_API_KEY?.trim();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_NINJAS_TIMEOUT_MS);

  try {
    const url =
      `https://api.api-ninjas.com/v1/airquality` +
      `?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`;
    const res = await fetch(url, {
      headers: { "X-Api-Key": apiKey },
      signal: controller.signal,
      next: { revalidate: 900 },
    });
    if (!res.ok) return null;

    const parsed = ApiNinjasAirSchema.safeParse(await res.json());
    if (!parsed.success) return null;

    return {
      overallAqi: Math.round(parsed.data.overall_aqi),
      pm25: parsed.data["PM2.5"]?.concentration ?? null,
      pm10: parsed.data.PM10?.concentration ?? null,
      no2: parsed.data.NO2?.concentration ?? null,
      o3: parsed.data.O3?.concentration ?? null,
      source: "api-ninjas",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
