import { AirResponseSchema, type AirResponse } from "@/lib/schemas/air";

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

/** Fetches and validates /api/air for the requested city on the client. */
export async function fetchCityAir(city: string): Promise<ClientAirOutcome> {
  try {
    const res = await fetch(`/api/air?city=${encodeURIComponent(city)}`, {
      method: "GET",
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      return {
        ok: false,
        message: errorMessageForStatus(res.status, errBody.error),
      };
    }

    const parsed = AirResponseSchema.safeParse(await res.json());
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
  }
}
