import type { HouseholdType } from "@/lib/schemas/domain";
import {
  ExplainResponseSchema,
  type ExplainResponse,
} from "@/lib/schemas/explain";

const EXPLAIN_CLIENT_TIMEOUT_MS = 10_000;

export interface ExplainRequestParams {
  readonly place: string;
  readonly household: HouseholdType;
  readonly pm24: readonly number[];
  readonly startHour: number;
}

export type ClientExplainOutcome =
  | { readonly ok: true; readonly data: ExplainResponse }
  | { readonly ok: false; readonly message: string };

/** Requests a plain-English summary from `POST /api/explain` with a 10s timeout and Zod check. */
export async function fetchExplanation(
  params: ExplainRequestParams
): Promise<ClientExplainOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EXPLAIN_CLIENT_TIMEOUT_MS);

  try {
    const res = await fetch("/api/explain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        place: params.place,
        household: params.household,
        pm24: [...params.pm24],
        startHour: params.startHour,
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        message:
          res.status === 429
            ? "Too many summary requests. Wait a moment and try again."
            : "Could not build the plain-English summary right now.",
      };
    }

    const raw: unknown = await res.json();
    const parsed = ExplainResponseSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        message: "Received an unexpected summary format.",
      };
    }

    return { ok: true, data: parsed.data };
  } catch {
    return {
      ok: false,
      message: "Could not reach the summary service right now.",
    };
  } finally {
    clearTimeout(timer);
  }
}
