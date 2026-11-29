import "server-only";
import { NextResponse } from "next/server";
import { API_ERROR } from "@/lib/schemas/apiError";
import { BodyLimitError, InvalidJsonError } from "@/lib/server/body";
import { CityNotFoundError, UpstreamError } from "@/lib/server/openmeteo";
import { DataGapError } from "@/lib/server/window24";
import type { AppError } from "@/lib/shared/errors";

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

const ERROR_STATUS_MAP: ReadonlyArray<
  readonly [abstract new (...args: never[]) => AppError, number]
> = [
  [BodyLimitError, 413],
  [InvalidJsonError, 400],
  [CityNotFoundError, 404],
  [DataGapError, 502],
  [UpstreamError, 502],
];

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
  for (const [ErrorClass, status] of ERROR_STATUS_MAP) {
    if (err instanceof ErrorClass) {
      return jsonError(err.code, status);
    }
  }
  return jsonError(API_ERROR.UPSTREAM_ERROR, 502);
}
