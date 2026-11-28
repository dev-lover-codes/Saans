import "server-only";
import {
  OpenMeteoAirSchema,
  OpenMeteoGeocodingSchema,
  type GeocodeItem,
  type OpenMeteoAirResponse,
} from "@/lib/schemas/openmeteo";

const FETCH_TIMEOUT_MS = 8000;

/** Domain error thrown when geocoding returns no matching city. */
export class CityNotFoundError extends Error {
  readonly code = "CITY_NOT_FOUND";
  constructor(message = "City not found.") {
    super(message);
    this.name = "CityNotFoundError";
  }
}

/** Domain error thrown when an upstream forecast call fails, times out, or violates its schema. */
export class UpstreamError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "UpstreamError";
    this.code = code;
  }
}

async function fetchJsonWithTimeout(
  url: string,
  revalidateSeconds: number
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: revalidateSeconds },
    });
    if (!res.ok) {
      throw new UpstreamError(
        "UPSTREAM_HTTP",
        `Upstream returned ${res.status}`
      );
    }
    return await res.json();
  } catch (err) {
    if (err instanceof UpstreamError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new UpstreamError("UPSTREAM_TIMEOUT", "Upstream request timed out");
    }
    throw new UpstreamError("UPSTREAM_FETCH", "Upstream request failed");
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resolves a validated city name to coordinates using Open-Meteo Geocoding.
 * Cached for 24 hours (86400s).
 */
export async function geocodeCity(city: string): Promise<GeocodeItem> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const raw = await fetchJsonWithTimeout(url, 86400);
  const parsed = OpenMeteoGeocodingSchema.safeParse(raw);
  if (!parsed.success) {
    throw new UpstreamError("UPSTREAM_SCHEMA", "Invalid geocoding response");
  }
  const first = parsed.data.results?.[0];
  if (!first) {
    throw new CityNotFoundError();
  }
  return first;
}

/**
 * Fetches 2-day hourly PM2.5 forecast for a coordinate pair from Open-Meteo.
 * Cached for 15 minutes (900s).
 */
export async function fetchPm25(
  lat: number,
  lon: number
): Promise<OpenMeteoAirResponse> {
  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${encodeURIComponent(String(lat))}` +
    `&longitude=${encodeURIComponent(String(lon))}` +
    `&hourly=pm2_5&forecast_days=2&timezone=auto`;
  const raw = await fetchJsonWithTimeout(url, 900);
  const parsed = OpenMeteoAirSchema.safeParse(raw);
  if (!parsed.success) {
    throw new UpstreamError("UPSTREAM_SCHEMA", "Invalid air-quality response");
  }
  return parsed.data;
}
