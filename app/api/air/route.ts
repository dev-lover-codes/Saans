import { NextResponse } from "next/server";
import { fetchApiNinjasAir } from "@/lib/api/apininjas";
import { fetchGroundStation } from "@/lib/api/openaq";
import {
  CityNotFoundError,
  fetchPm25,
  geocodeCity,
  UpstreamError,
} from "@/lib/api/openmeteo";
import {
  checkRequestGuards,
  createRateLimiter,
  getClientIp,
} from "@/lib/api/rateLimit";
import { fetchWaqiAir } from "@/lib/api/waqi";
import { DataGapError, pickWindow24 } from "@/lib/api/window24";
import { CityQuerySchema } from "@/lib/schemas/openmeteo";

export const dynamic = "force-dynamic";

export const airRateLimiter = createRateLimiter({
  limit: 20,
  windowMs: 60_000,
});

export async function GET(request: Request): Promise<NextResponse> {
  const guard = checkRequestGuards(request);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const ip = getClientIp(request);
  const rate = airRateLimiter.check(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED" },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawCity = searchParams.get("city") ?? "";
  const cityParsed = CityQuerySchema.safeParse(rawCity);
  if (!cityParsed.success) {
    return NextResponse.json({ error: "INVALID_CITY" }, { status: 400 });
  }

  try {
    const geo = await geocodeCity(cityParsed.data);

    const [airResult, groundResult, ninjasResult, waqiResult] =
      await Promise.allSettled([
        fetchPm25(geo.latitude, geo.longitude),
        fetchGroundStation(geo.latitude, geo.longitude),
        fetchApiNinjasAir(geo.latitude, geo.longitude),
        fetchWaqiAir(geo.latitude, geo.longitude),
      ]);

    if (airResult.status === "rejected") {
      throw airResult.reason;
    }

    const air = airResult.value;
    const { startHour, pm24 } = pickWindow24(
      air.hourly.time,
      air.hourly.pm2_5,
      air.utc_offset_seconds ?? 0
    );

    const groundStation =
      groundResult.status === "fulfilled" ? groundResult.value : null;
    const liveAqi =
      ninjasResult.status === "fulfilled" ? ninjasResult.value : null;
    const waqi = waqiResult.status === "fulfilled" ? waqiResult.value : null;

    return NextResponse.json(
      {
        place: geo.name,
        country: geo.country ?? "",
        lat: geo.latitude,
        lon: geo.longitude,
        startHour,
        pm24,
        source: "open-meteo" as const,
        fetchedAt: new Date().toISOString(),
        ...(groundStation ? { groundStation } : {}),
        ...(liveAqi ? { liveAqi } : {}),
        ...(waqi ? { waqi } : {}),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": waqi
            ? "private, no-store"
            : "public, s-maxage=900, stale-while-revalidate=3600",
        },
      }
    );
  } catch (err) {
    if (err instanceof CityNotFoundError) {
      return NextResponse.json({ error: err.code }, { status: 404 });
    }
    if (err instanceof DataGapError) {
      return NextResponse.json({ error: err.code }, { status: 502 });
    }
    if (err instanceof UpstreamError) {
      return NextResponse.json({ error: err.code }, { status: 502 });
    }
    return NextResponse.json({ error: "UPSTREAM_ERROR" }, { status: 502 });
  }
}
