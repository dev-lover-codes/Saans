import "server-only";
import { NextResponse } from "next/server";
import { API_ERROR } from "@/lib/schemas/apiError";
import { BodyLimitError, InvalidJsonError } from "@/lib/server/body";
import { CityNotFoundError, UpstreamError } from "@/lib/server/openmeteo";
import { DataGapError } from "@/lib/server/window24";

export { API_ERROR };

/** Shared security headers applied to every `/api/*` JSON response. */
export const API_SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
} as const;

/** Optional response configuration accepted by {@link jsonOk}. */
export interface JsonOkOptions {
  readonly status?: number;
  readonly cacheControl?: string;
  readonly headers?: Record<string, string>;
}

/** Builds a JSON success response with hardened security and cache headers. */
export function jsonOk(
  data: unknown,
  options: JsonOkOptions = {}
): NextResponse {
  const { status = 200, cacheControl = "no-store", headers } = options;
  return NextResponse.json(data, {
    status,
    headers: {
      ...API_SECURITY_HEADERS,
      "Cache-Control": cacheControl,
      ...headers,
    },
  });
}

/** Builds a non-cacheable JSON error response with hardened security headers. */
export function jsonError(
  code: string,
  status: number,
  extraHeaders?: Record<string, string>
): NextResponse {
  return NextResponse.json(
    { error: code },
    {
      status,
      headers: {
        ...API_SECURITY_HEADERS,
        "Cache-Control": "no-store",
        ...extraHeaders,
      },
    }
  );
}

/** Maps typed server domain/upstream errors into safe HTTP JSON responses. */
export function errorToResponse(err: unknown): NextResponse {
  if (err instanceof BodyLimitError) {
    return jsonError(err.code, 413);
  }
  if (err instanceof InvalidJsonError) {
    return jsonError(err.code, 400);
  }
  if (err instanceof CityNotFoundError) {
    return jsonError(err.code, 404);
  }
  if (err instanceof DataGapError || err instanceof UpstreamError) {
    return jsonError(err.code, 502);
  }
  return jsonError(API_ERROR.UPSTREAM_ERROR, 502);
}
