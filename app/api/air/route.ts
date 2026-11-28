import { NextResponse } from "next/server";
import { buildAirResponse } from "@/lib/server/airService";
import { guardRequest } from "@/lib/server/guard";
import { CityNotFoundError, UpstreamError } from "@/lib/server/openmeteo";
import { createRateLimiter } from "@/lib/server/rateLimit";
import { DataGapError } from "@/lib/server/window24";
import { CityQuerySchema } from "@/lib/schemas/query";

export const dynamic = "force-dynamic";

export const airRateLimiter = createRateLimiter({
  limit: 20,
  windowMs: 60_000,
});

const NO_SNIFF = { "X-Content-Type-Options": "nosniff" } as const;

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
    return NextResponse.json(
      { error: "INVALID_CITY" },
      { status: 400, headers: NO_SNIFF }
    );
  }

  try {
    const payload = await buildAirResponse(cityParsed.data);
    return NextResponse.json(payload, {
      status: 200,
      headers: {
        ...NO_SNIFF,
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
      },
    });
  } catch (err) {
    if (err instanceof CityNotFoundError) {
      return NextResponse.json(
        { error: err.code },
        { status: 404, headers: NO_SNIFF }
      );
    }
    if (err instanceof DataGapError || err instanceof UpstreamError) {
      return NextResponse.json(
        { error: err.code },
        { status: 502, headers: NO_SNIFF }
      );
    }
    return NextResponse.json(
      { error: "UPSTREAM_ERROR" },
      { status: 502, headers: NO_SNIFF }
    );
  }
}
