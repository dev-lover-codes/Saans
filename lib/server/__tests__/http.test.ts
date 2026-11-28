import { describe, expect, it } from "vitest";
import { BodyLimitError, InvalidJsonError } from "@/lib/server/body";
import {
  API_ERROR,
  errorToResponse,
  jsonError,
  jsonOk,
} from "@/lib/server/http";
import { CityNotFoundError, UpstreamError } from "@/lib/server/openmeteo";
import { DataGapError } from "@/lib/server/window24";

describe("shared server HTTP helpers", () => {
  it("sets strict API CSP, nosniff, and Cache-Control headers on jsonOk and jsonError", async () => {
    const ok = jsonOk({ ok: true }, { cacheControl: "public, s-maxage=900" });
    expect(ok.status).toBe(200);
    expect(ok.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(ok.headers.get("Content-Security-Policy")).toBe(
      "default-src 'none'; frame-ancestors 'none'"
    );
    expect(ok.headers.get("Cache-Control")).toBe("public, s-maxage=900");
    expect(await ok.json()).toEqual({ ok: true });

    const defaultOk = jsonOk({ value: 1 });
    expect(defaultOk.headers.get("Cache-Control")).toBe("no-store");

    const err = jsonError(API_ERROR.INVALID_INPUT, 400, { "X-Extra": "1" });
    expect(err.status).toBe(400);
    expect(err.headers.get("Cache-Control")).toBe("no-store");
    expect(err.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(err.headers.get("Content-Security-Policy")).toBe(
      "default-src 'none'; frame-ancestors 'none'"
    );
    expect(err.headers.get("X-Extra")).toBe("1");
    expect(await err.json()).toEqual({ error: "INVALID_INPUT" });
  });

  it("maps domain and unknown errors via errorToResponse", async () => {
    const notFound = errorToResponse(new CityNotFoundError());
    expect(notFound.status).toBe(404);
    expect(await notFound.json()).toEqual({ error: "CITY_NOT_FOUND" });

    const gap = errorToResponse(new DataGapError("TOO_MANY_GAPS", "gaps"));
    expect(gap.status).toBe(502);
    expect(await gap.json()).toEqual({ error: "TOO_MANY_GAPS" });

    const upstream = errorToResponse(new UpstreamError("UPSTREAM_HTTP", "500"));
    expect(upstream.status).toBe(502);
    expect(await upstream.json()).toEqual({ error: "UPSTREAM_HTTP" });

    const unknown = errorToResponse(new Error("boom"));
    expect(unknown.status).toBe(502);
    expect(await unknown.json()).toEqual({ error: "UPSTREAM_ERROR" });

    expect(errorToResponse(new BodyLimitError(4096)).status).toBe(413);
    expect(errorToResponse(new InvalidJsonError()).status).toBe(400);
  });
});
