import { NextResponse } from "next/server";
import { getClientIp, type RateLimiter } from "@/lib/server/rateLimit";

export interface GuardOptions {
  readonly limiter: RateLimiter;
  readonly maxBodyBytes: number;
  readonly requireSameOrigin: boolean;
}

export type GuardOutcome =
  | { readonly ok: true }
  | { readonly ok: false; readonly response: NextResponse };

function apiError(
  error: string,
  status: number,
  extraHeaders?: Record<string, string>
): NextResponse {
  return NextResponse.json(
    { error },
    {
      status,
      headers: {
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
        ...extraHeaders,
      },
    }
  );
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

  const allowedHosts = new Set<string>();
  const reqHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (reqHost) {
    const firstHost = reqHost.split(",")[0]?.trim().toLowerCase();
    if (firstHost) {
      allowedHosts.add(firstHost);
    }
  }

  try {
    allowedHosts.add(new URL(request.url).host.toLowerCase());
  } catch {
    // Ignore malformed internal request.url
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      allowedHosts.add(new URL(siteUrl).host.toLowerCase());
    } catch {
      // Ignore invalid env URL
    }
  }

  return allowedHosts.has(originHost);
}

function validateJsonSameOrigin(request: Request): NextResponse | null {
  if (!isAllowedOrigin(request)) {
    return apiError("FORBIDDEN_ORIGIN", 403);
  }
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return apiError("UNSUPPORTED_MEDIA_TYPE", 415);
  }
  return null;
}

/**
 * Applies shared API route security guards:
 * User-Agent check, optional same-origin + JSON Content-Type check,
 * Content-Length cap, and sliding-window IP rate limiting.
 */
export function guardRequest(
  request: Request,
  options: GuardOptions
): GuardOutcome {
  const ua = request.headers.get("user-agent");
  if (!ua || ua.trim().length === 0 || ua.length > 512) {
    return { ok: false, response: apiError("INVALID_USER_AGENT", 400) };
  }

  if (options.requireSameOrigin) {
    const originErr = validateJsonSameOrigin(request);
    if (originErr) return { ok: false, response: originErr };
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const bytes = Number.parseInt(contentLength, 10);
    if (!Number.isFinite(bytes) || bytes < 0 || bytes > options.maxBodyBytes) {
      return { ok: false, response: apiError("PAYLOAD_TOO_LARGE", 413) };
    }
  }

  const ip = getClientIp(request);
  const rate = options.limiter.check(ip);
  if (!rate.allowed) {
    return {
      ok: false,
      response: apiError("RATE_LIMITED", 429, {
        "Retry-After": String(rate.retryAfterSeconds),
      }),
    };
  }

  return { ok: true };
}
