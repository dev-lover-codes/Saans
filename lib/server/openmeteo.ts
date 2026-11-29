import "server-only";
import { API_ERROR } from "@/lib/schemas/apiError";
import {
  OpenMeteoAirSchema,
  OpenMeteoGeocodingSchema,
  type GeocodeItem,
  type OpenMeteoAirResponse,
} from "@/lib/schemas/openmeteo";
import { AppError } from "@/lib/shared/errors";
import { fetchWithTimeout } from "@/lib/shared/fetchWithTimeout";

const FETCH_TIMEOUT_MS = 8000;

/** Error codes thrown when an Open-Meteo upstream request fails. */
export type UpstreamErrorCode =
  "UPSTREAM_HTTP" | "UPSTREAM_TIMEOUT" | "UPSTREAM_FETCH" | "UPSTREAM_SCHEMA";

/** Domain error thrown when geocoding returns no matching city. */
export class CityNotFoundError extends AppError<
  typeof API_ERROR.CITY_NOT_FOUND
> {
  constructor(message = "City not found.") {
    super(API_ERROR.CITY_NOT_FOUND, message);
  }
}

/** Domain error thrown when an upstream forecast call fails, times out, or violates its schema. */
export class UpstreamError extends AppError<UpstreamErrorCode> {}

/** Builds the Open-Meteo geocoding lookup URL for a city query. */
export function buildGeocodeUrl(city: string): string {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", city);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");
  return url.toString();
}

/** Builds the Open-Meteo 48-hour PM2.5 forecast URL for coordinates. */
export function buildAirQualityUrl(lat: number, lon: number): string {
  const url = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));
  url.searchParams.set("hourly", "pm2_5");
  url.searchParams.set("forecast_days", "2");
  url.searchParams.set("timezone", "auto");
  return url.toString();
}

async function fetchJsonWithTimeout(
  url: string,
  revalidateSeconds: number
): Promise<unknown> {
  try {
    const res = await fetchWithTimeout(
      url,
      { next: { revalidate: revalidateSeconds } },
      FETCH_TIMEOUT_MS
    );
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
  }
}

/**
 * Resolves a validated city name to coordinates using Open-Meteo Geocoding.
 * Cached for 24 hours (86400s).
 */
export async function geocodeCity(city: string): Promise<GeocodeItem> {
  const raw = await fetchJsonWithTimeout(buildGeocodeUrl(city), 86400);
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
  const raw = await fetchJsonWithTimeout(buildAirQualityUrl(lat, lon), 900);
  const parsed = OpenMeteoAirSchema.safeParse(raw);
  if (!parsed.success) {
    throw new UpstreamError("UPSTREAM_SCHEMA", "Invalid air-quality response");
  }
  return parsed.data;
}
