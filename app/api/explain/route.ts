import type { NextResponse } from "next/server";
import { explain } from "@/lib/ai/explain";
import { computeSwaps } from "@/lib/model/swaps";
import { ExplainRequestSchema } from "@/lib/schemas/explain";
import { guardRequest } from "@/lib/server/guard";
import { API_ERROR, jsonError, jsonOk } from "@/lib/server/http";
import { explainRateLimiter } from "@/lib/server/limiters";

export const dynamic = "force-dynamic";

/** Handles `POST /api/explain` with server-computed swap savings and safe AI fallback. */
export async function POST(request: Request): Promise<NextResponse> {
  const guard = guardRequest(request, {
    limiter: explainRateLimiter,
    maxBodyBytes: 4096,
    requireSameOrigin: true,
  });
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(API_ERROR.INVALID_JSON, 400);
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
