import type { NextResponse } from "next/server";
import { explain } from "@/lib/ai/explain";
import { computeSwaps } from "@/lib/model/swaps";
import { ExplainRequestSchema } from "@/lib/schemas/explain";
import { readJsonWithLimit } from "@/lib/server/body";
import { guardRequest } from "@/lib/server/guard";
import {
  API_ERROR,
  errorToResponse,
  jsonError,
  jsonOk,
} from "@/lib/server/http";
import { explainRateLimiter } from "@/lib/server/limiters";

/** Forces per-request runtime execution for AI explanations and rate limiting. */
export const dynamic = "force-dynamic";

const MAX_EXPLAIN_BODY_BYTES = 4096;

/** Handles `POST /api/explain` with streamed byte limit, server-side swaps, and AI fallback. */
export async function POST(request: Request): Promise<NextResponse> {
  const guard = guardRequest(request, {
    limiter: explainRateLimiter,
    maxBodyBytes: MAX_EXPLAIN_BODY_BYTES,
    requireSameOrigin: true,
  });
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await readJsonWithLimit(request, MAX_EXPLAIN_BODY_BYTES);
  } catch (err) {
    return errorToResponse(err);
  }

  const parsed = ExplainRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(API_ERROR.INVALID_INPUT, 400);
  }

  const { place, household, pm24, startHour = 0 } = parsed.data;
  const { swaps } = computeSwaps(pm24, household, startHour);
  const result = await explain({ swaps, household, place, pm24, startHour });

  return jsonOk(result);
}
