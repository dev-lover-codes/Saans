import type { NextResponse } from "next/server";
import { CityQuerySchema } from "@/lib/schemas/query";
import { buildAirResponse } from "@/lib/server/airService";
import { guardRequest } from "@/lib/server/guard";
import {
  API_ERROR,
  errorToResponse,
  jsonError,
  jsonOk,
} from "@/lib/server/http";
import { airRateLimiter } from "@/lib/server/limiters";

/** Forces per-request runtime execution for live proxy lookups and rate limiting. */
export const dynamic = "force-dynamic";

const AIR_CACHE_HEADER = "public, s-maxage=900, stale-while-revalidate=3600";

/** Handles `GET /api/air?city=<name>` via validated proxy and dose model payload. */
export async function GET(request: Request): Promise<NextResponse> {
  const guard = guardRequest(request, {
    limiter: airRateLimiter,
    maxBodyBytes: 4096,
    requireSameOrigin: false,
  });
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const cityParsed = CityQuerySchema.safeParse(searchParams.get("city") ?? "");
  if (!cityParsed.success) {
    return jsonError(API_ERROR.INVALID_CITY, 400);
  }

  try {
    const payload = await buildAirResponse(cityParsed.data);
    return jsonOk(payload, { cacheControl: AIR_CACHE_HEADER });
  } catch (err) {
    return errorToResponse(err);
  }
}
