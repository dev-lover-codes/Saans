import "server-only";
import type { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/server/env";
import { API_ERROR, jsonError } from "@/lib/server/http";
import { getClientIp, type RateLimiter } from "@/lib/server/rateLimit";

/** Security guard configuration passed into {@link guardRequest}. */
export interface GuardOptions {
  readonly limiter: RateLimiter;
  readonly maxBodyBytes: number;
  readonly requireSameOrigin: boolean;
}

/** Pass/reject outcome returned by {@link guardRequest}. */
export type GuardOutcome =
  | { readonly ok: true }
  | { readonly ok: false; readonly response: NextResponse };

function addEnvHost(hosts: Set<string>, rawValue: string | undefined): void {
  const trimmed = rawValue?.trim();
  if (!trimmed) return;
  try {
    const withScheme = trimmed.includes("://") ? trimmed : `https://${trimmed}`;
    hosts.add(new URL(withScheme).host.toLowerCase());
  } catch {
    // Ignore malformed host env values
  }
}

function isAllowedOrigin(request: Request): boolean {
  const originHeader = request.headers.get("origin");
  if (!originHeader) return false;

  let originHost: string;
  try {
    originHost = new URL(originHeader).host.toLowerCase();
  } catch {
    return false;
  }

  // Do NOT trust client-controlled x-forwarded-host headers.
  const allowedHosts = new Set<string>();
  const reqHost = request.headers.get("host");
  if (reqHost) {
    const firstHost = reqHost.split(",")[0]?.trim().toLowerCase();
    if (firstHost) allowedHosts.add(firstHost);
  }

  try {
    allowedHosts.add(new URL(request.url).host.toLowerCase());
  } catch {
    // Ignore malformed internal request.url
  }

  const env = getServerEnv();
  addEnvHost(allowedHosts, env.NEXT_PUBLIC_SITE_URL);
  addEnvHost(allowedHosts, env.VERCEL_PROJECT_PRODUCTION_URL);
  addEnvHost(allowedHosts, env.VERCEL_URL);

  return allowedHosts.has(originHost);
}

function validateJsonSameOrigin(request: Request): NextResponse | null {
  const fetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (fetchSite && fetchSite !== "same-origin") {
    return jsonError(API_ERROR.FORBIDDEN_ORIGIN, 403);
  }

  if (!isAllowedOrigin(request)) {
    return jsonError(API_ERROR.FORBIDDEN_ORIGIN, 403);
  }

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return jsonError(API_ERROR.UNSUPPORTED_MEDIA_TYPE, 415);
  }
  return null;
}

/**
 * Applies shared API route security guards:
 * User-Agent check, optional same-origin + Sec-Fetch-Site + JSON Content-Type check,
 * Content-Length cap, and sliding-window IP rate limiting.
 */
export function guardRequest(
  request: Request,
  options: GuardOptions
): GuardOutcome {
  const ua = request.headers.get("user-agent");
  if (!ua || ua.trim().length === 0 || ua.length > 512) {
    return {
      ok: false,
      response: jsonError(API_ERROR.INVALID_USER_AGENT, 400),
    };
  }

  if (options.requireSameOrigin) {
    const originErr = validateJsonSameOrigin(request);
    if (originErr) return { ok: false, response: originErr };
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const bytes = Number.parseInt(contentLength, 10);
    if (!Number.isFinite(bytes) || bytes < 0 || bytes > options.maxBodyBytes) {
      return {
        ok: false,
        response: jsonError(API_ERROR.PAYLOAD_TOO_LARGE, 413),
      };
    }
  }

  const ip = getClientIp(request);
  const rate = options.limiter.check(ip);
  if (!rate.allowed) {
    return {
      ok: false,
      response: jsonError(API_ERROR.RATE_LIMITED, 429, {
        "Retry-After": String(rate.retryAfterSeconds),
      }),
    };
  }

  return { ok: true };
}
