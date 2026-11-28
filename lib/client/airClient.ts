import { MESSAGES } from "@/lib/content/messages";
import { AirResponseSchema, type AirResponse } from "@/lib/schemas/air";
import { ApiErrorSchema } from "@/lib/schemas/apiError";

const AIR_CLIENT_TIMEOUT_MS = 10_000;

/** Tagged union representing a validated or error `/api/air` fetch outcome. */
export type ClientAirOutcome =
  | { readonly ok: true; readonly data: AirResponse }
  | { readonly ok: false; readonly message: string };

function errorMessageForStatus(status: number, code?: string): string {
  if (status === 404 || code === "CITY_NOT_FOUND") {
    return MESSAGES.cityNotFound;
  }
  if (status === 429) {
    return MESSAGES.rateLimited;
  }
  if (status === 400) {
    return MESSAGES.invalidCityChars;
  }
  return MESSAGES.offlineFallback;
}

/** Fetches and validates `/api/air` for the requested city with a 10s timeout. */
export async function fetchCityAir(city: string): Promise<ClientAirOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AIR_CLIENT_TIMEOUT_MS);

  try {
    const res = await fetch(`/api/air?city=${encodeURIComponent(city)}`, {
      method: "GET",
      signal: controller.signal,
    });
    if (!res.ok) {
      const rawErr: unknown = await res.json().catch(() => null);
      const parsedErr = ApiErrorSchema.safeParse(rawErr);
      return {
        ok: false,
        message: errorMessageForStatus(
          res.status,
          parsedErr.success ? parsedErr.data.error : undefined
        ),
      };
    }

    const rawBody: unknown = await res.json();
    const parsed = AirResponseSchema.safeParse(rawBody);
    if (!parsed.success) {
      return {
        ok: false,
        message: MESSAGES.unexpectedAirData,
      };
    }

    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      message: MESSAGES.offlineFallback,
    };
  } finally {
    clearTimeout(timer);
  }
}
