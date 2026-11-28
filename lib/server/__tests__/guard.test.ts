import { describe, expect, it } from "vitest";
import { guardRequest } from "@/lib/server/guard";
import { createRateLimiter, getClientIp } from "@/lib/server/rateLimit";

describe("getClientIp", () => {
  it("ignores spoofed x-forwarded-for and validates with isIP", () => {
    const spoofed = new Request("http://localhost:3000/api/air", {
      headers: {
        "x-forwarded-for": "1.2.3.4",
      },
    });
    expect(getClientIp(spoofed)).toBe("unknown");

    const vercel = new Request("http://localhost:3000/api/air", {
      headers: {
        "x-forwarded-for": "1.2.3.4",
        "x-vercel-forwarded-for": "198.51.100.7, 10.0.0.1",
      },
    });
    expect(getClientIp(vercel)).toBe("198.51.100.7");

    const realIp = new Request("http://localhost:3000/api/air", {
      headers: { "x-real-ip": "2001:db8::1" },
    });
    expect(getClientIp(realIp)).toBe("2001:db8::1");

    const badIp = new Request("http://localhost:3000/api/air", {
      headers: { "x-real-ip": "not-an-ip;drop" },
    });
    expect(getClientIp(badIp)).toBe("unknown");
  });
});

describe("bounded rate limiter", () => {
  it("caps keys at maxKeys and purges expired buckets after 60s", () => {
    let clock = 1000;
    const limiter = createRateLimiter({
      limit: 5,
      windowMs: 10_000,
      maxKeys: 3,
      now: () => clock,
    });

    limiter.check("10.0.0.1");
    limiter.check("10.0.0.2");
    limiter.check("10.0.0.3");
    expect(limiter.size()).toBe(3);

    // Adding a 4th key evicts the oldest
    limiter.check("10.0.0.4");
    expect(limiter.size()).toBe(3);

    // Advance 61s so purgeExpired cleans all older buckets
    clock += 61_000;
    limiter.check("10.0.0.5");
    expect(limiter.size()).toBe(1);

    // Purge with mixed expired + fresh entries hits the `buckets.set(k, fresh)` branch
    let longClock = 0;
    const longWin = createRateLimiter({
      limit: 5,
      windowMs: 120_000,
      maxKeys: 5,
      now: () => longClock,
    });
    longWin.check("10.0.0.9");
    longClock += 61_000;
    longWin.check("10.0.0.10");
    expect(longWin.size()).toBe(2);
  });
});

describe("guardRequest", () => {
  it("enforces Origin, Content-Type, Content-Length, User-Agent, and rate limit", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000 });

    // Missing Origin on POST
    const noOrigin = new Request("http://localhost:3000/api/explain", {
      method: "POST",
      headers: {
        "user-agent": "Vitest/1.0",
        host: "localhost:3000",
        "content-type": "application/json",
      },
    });
    const res403 = guardRequest(noOrigin, {
      limiter,
      maxBodyBytes: 4096,
      requireSameOrigin: true,
    });
    expect(res403.ok).toBe(false);
    if (!res403.ok) expect(res403.response.status).toBe(403);

    // Cross-site Origin
    const evilOrigin = new Request("http://localhost:3000/api/explain", {
      method: "POST",
      headers: {
        "user-agent": "Vitest/1.0",
        host: "localhost:3000",
        origin: "https://evil.example",
        "content-type": "application/json",
      },
    });
    const resEvil = guardRequest(evilOrigin, {
      limiter,
      maxBodyBytes: 4096,
      requireSameOrigin: true,
    });
    expect(resEvil.ok).toBe(false);
    if (!resEvil.ok) expect(resEvil.response.status).toBe(403);

    // Non-JSON Content-Type -> 415
    const wrongType = new Request("http://localhost:3000/api/explain", {
      method: "POST",
      headers: {
        "user-agent": "Vitest/1.0",
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "content-type": "text/plain",
      },
    });
    const res415 = guardRequest(wrongType, {
      limiter,
      maxBodyBytes: 4096,
      requireSameOrigin: true,
    });
    expect(res415.ok).toBe(false);
    if (!res415.ok) expect(res415.response.status).toBe(415);

    // Oversized payload -> 413
    const tooBig = new Request("http://localhost:3000/api/explain", {
      method: "POST",
      headers: {
        "user-agent": "Vitest/1.0",
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "content-type": "application/json",
        "content-length": "9000",
      },
    });
    const res413 = guardRequest(tooBig, {
      limiter,
      maxBodyBytes: 4096,
      requireSameOrigin: true,
    });
    expect(res413.ok).toBe(false);
    if (!res413.ok) expect(res413.response.status).toBe(413);

    // Malformed Origin header -> 403
    const badOrigin = new Request("http://localhost:3000/api/explain", {
      method: "POST",
      headers: {
        "user-agent": "Vitest/1.0",
        host: "localhost:3000",
        origin: "not-a-valid-url",
        "content-type": "application/json",
      },
    });
    expect(
      guardRequest(badOrigin, {
        limiter,
        maxBodyBytes: 4096,
        requireSameOrigin: true,
      }).ok
    ).toBe(false);

    // Valid and invalid NEXT_PUBLIC_SITE_URL
    const prevSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "not-a-url";
    const siteReq = new Request("http://internal/api/explain", {
      method: "POST",
      headers: {
        "user-agent": "Vitest/1.0",
        origin: "https://saans.example",
        "content-type": "application/json",
      },
    });
    expect(
      guardRequest(siteReq, {
        limiter,
        maxBodyBytes: 4096,
        requireSameOrigin: true,
      }).ok
    ).toBe(false);

    process.env.NEXT_PUBLIC_SITE_URL = "https://saans.example";
    expect(
      guardRequest(siteReq, {
        limiter,
        maxBodyBytes: 4096,
        requireSameOrigin: true,
      }).ok
    ).toBe(true);
    if (prevSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prevSiteUrl;

    // Spoofed x-forwarded-host must NOT be trusted
    const spoofedFwd = new Request("http://localhost:3000/api/explain", {
      method: "POST",
      headers: {
        "user-agent": "Vitest/1.0",
        host: "localhost:3000",
        "x-forwarded-host": "attacker.example",
        origin: "https://attacker.example",
        "content-type": "application/json",
      },
    });
    expect(
      guardRequest(spoofedFwd, {
        limiter,
        maxBodyBytes: 4096,
        requireSameOrigin: true,
      }).ok
    ).toBe(false);

    // Sec-Fetch-Site blocks cross-site even with matching Origin, allows same-origin
    const crossSite = new Request("http://localhost:3000/api/explain", {
      method: "POST",
      headers: {
        "user-agent": "Vitest/1.0",
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "sec-fetch-site": "cross-site",
        "content-type": "application/json",
      },
    });
    expect(
      guardRequest(crossSite, {
        limiter,
        maxBodyBytes: 4096,
        requireSameOrigin: true,
      }).ok
    ).toBe(false);

    const freshLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 });
    const prevProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "saans.vercel.app";
    const sameSite = new Request("http://internal/api/explain", {
      method: "POST",
      headers: {
        "user-agent": "Vitest/1.0",
        origin: "https://saans.vercel.app",
        "sec-fetch-site": "same-origin",
        "content-type": "application/json",
      },
    });
    expect(
      guardRequest(sameSite, {
        limiter: freshLimiter,
        maxBodyBytes: 4096,
        requireSameOrigin: true,
      }).ok
    ).toBe(true);
    if (prevProdUrl === undefined) {
      delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    } else {
      process.env.VERCEL_PROJECT_PRODUCTION_URL = prevProdUrl;
    }
  });
});
