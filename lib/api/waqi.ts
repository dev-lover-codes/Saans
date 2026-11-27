import { WaqiFeedSchema } from "@/lib/schemas/openmeteo";

export interface WaqiAttribution {
  readonly name: string;
  readonly url: string;
}

export interface WaqiReading {
  readonly aqi: number;
  readonly stationName: string;
  readonly pm25Aqi: number | null;
  readonly pm10Aqi: number | null;
  readonly dominantPollutant: string | null;
  readonly updatedAt: string | null;
  readonly attributions: readonly WaqiAttribution[];
  readonly source: "waqi";
}

const WAQI_TIMEOUT_MS = 3000;

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Fetches real-time station AQI & EPA attributions from the World Air Quality Index (WAQI)
 * for `(lat, lon)` when `WAQI_API_TOKEN` is set on the server.
 * Uses `cache: "no-store"` per WAQI data-usage terms and never blocks the primary forecast.
 */
export async function fetchWaqiAir(
  lat: number,
  lon: number
): Promise<WaqiReading | null> {
  const token = process.env.WAQI_API_TOKEN?.trim();
  if (!token) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WAQI_TIMEOUT_MS);

  try {
    const url =
      `https://api.waqi.info/feed/geo:${encodeURIComponent(String(lat))};${encodeURIComponent(String(lon))}/` +
      `?token=${encodeURIComponent(token)}`;
    const res = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const parsed = WaqiFeedSchema.safeParse(await res.json());
    if (!parsed.success) return null;

    const { data } = parsed.data;
    const numericAqi =
      typeof data.aqi === "number" ? data.aqi : Number(data.aqi);
    if (!Number.isFinite(numericAqi)) return null;

    const safeAttributions = (data.attributions ?? [])
      .filter((a) => isSafeHttpUrl(a.url))
      .slice(0, 4);

    return {
      aqi: Math.round(numericAqi),
      stationName: data.city.name,
      pm25Aqi: data.iaqi?.pm25 ? Math.round(data.iaqi.pm25.v) : null,
      pm10Aqi: data.iaqi?.pm10 ? Math.round(data.iaqi.pm10.v) : null,
      dominantPollutant: data.dominentpol ?? null,
      updatedAt: data.time?.iso ?? data.time?.s ?? null,
      attributions: safeAttributions,
      source: "waqi",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
