import { NextResponse } from "next/server";
import { z } from "zod";
import { explain } from "@/lib/ai/explain";
import { guardRequest } from "@/lib/server/guard";
import { createRateLimiter } from "@/lib/server/rateLimit";
import { computeSwaps } from "@/lib/model/swaps";
import { HouseholdSchema, Pm24Schema } from "@/lib/schemas/domain";

export const dynamic = "force-dynamic";

export const explainRateLimiter = createRateLimiter({
  limit: 10,
  windowMs: 60_000,
});

const ExplainRequestSchema = z.strictObject({
  place: z.string().trim().min(2).max(80),
  household: HouseholdSchema,
  pm24: Pm24Schema,
  startHour: z.number().int().min(0).max(23).optional(),
});

const EXPLAIN_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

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
    return NextResponse.json(
      { error: "INVALID_JSON" },
      { status: 400, headers: EXPLAIN_HEADERS }
    );
  }

  const parsed = ExplainRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT" },
      { status: 400, headers: EXPLAIN_HEADERS }
    );
  }

  const { place, household, pm24, startHour = 0 } = parsed.data;
  const { swaps } = computeSwaps(pm24, household, startHour);
  const result = await explain({ swaps, household, place, pm24, startHour });

  return NextResponse.json(result, { status: 200, headers: EXPLAIN_HEADERS });
}
