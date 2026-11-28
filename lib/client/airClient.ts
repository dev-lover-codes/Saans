import { AirResponseSchema, type AirResponse } from "@/lib/schemas/air";
import { ApiErrorSchema } from "@/lib/schemas/apiError";

const AIR_CLIENT_TIMEOUT_MS = 10_000;

export type ClientAirOutcome =
  | { readonly ok: true; readonly data: AirResponse }
  | { readonly ok: false; readonly message: string };

function errorMessageForStatus(status: number, code?: string): string {
  if (status === 404 || code === "CITY_NOT_FOUND") {
    return "We could not find that city. Check the spelling.";
  }
  if (status === 429) {
    return "Too many requests right now. Please wait a minute and try again.";
  }
  if (status === 400) {
    return "Use letters, spaces, dots or hyphens for the city name.";
  }
  return "Live data is not reachable right now. Showing labelled sample data instead.";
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
        message:
          "Received unexpected air data. Showing labelled sample data instead.",
      };
    }

    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      message:
        "Live data is not reachable right now. Showing labelled sample data instead.",
    };
  } finally {
    clearTimeout(timer);
  }
}
