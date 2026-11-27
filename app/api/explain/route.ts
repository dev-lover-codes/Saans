import { NextResponse } from "next/server";
import { z } from "zod";
import { explain } from "@/lib/ai/explain";
import {
  checkRequestGuards,
  createRateLimiter,
  getClientIp,
} from "@/lib/api/rateLimit";
import { computeSwaps } from "@/lib/model/swaps";
import { HouseholdSchema, Pm24Schema } from "@/lib/schemas/domain";

export const dynamic = "force-dynamic";

export const explainRateLimiter = createRateLimiter({
  limit: 10,
  windowMs: 60_000,
});

const ExplainRequestSchema = z
  .object({
    place: z.string().trim().min(2).max(80),
    household: HouseholdSchema,
    pm24: Pm24Schema,
    startHour: z.number().int().min(0).max(23).optional(),
  })
  .strict();

export async function POST(request: Request): Promise<NextResponse> {
  const guard = checkRequestGuards(request, 4096);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const ip = getClientIp(request);
  const rate = explainRateLimiter.check(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED" },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = ExplainRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const { place, household, pm24, startHour = 0 } = parsed.data;
  const { swaps } = computeSwaps(pm24, household, startHour);
  const result = await explain(swaps, household, place, pm24, startHour);

  return NextResponse.json(result, { status: 200 });
}
