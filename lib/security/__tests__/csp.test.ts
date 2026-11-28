import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { buildCspHeader } from "@/lib/security/csp";
import { proxy } from "@/proxy";

describe("CSP builder and proxy hook", () => {
  it("builds strict production CSP without unsafe-inline or unsafe-eval in script-src", () => {
    const csp = buildCspHeader("abc123==", false);
    const scriptDirective = csp
      .split(";")
      .map((s) => s.trim())
      .find((d) => d.startsWith("script-src"));

    expect(scriptDirective).toContain("'nonce-abc123=='");
    expect(scriptDirective).toContain("'strict-dynamic'");
    expect(scriptDirective).not.toContain("'unsafe-inline'");
    expect(scriptDirective).not.toContain("'unsafe-eval'");
    expect(csp).toContain("img-src 'self' data:");
    expect(csp).not.toContain("images.higgs.ai");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("allows unsafe-eval and ws: only in development mode", () => {
    const devCsp = buildCspHeader("devnonce", true);
    expect(devCsp).toContain("'unsafe-eval'");
    expect(devCsp).toContain("connect-src 'self' ws: wss:");
    expect(devCsp).not.toContain("upgrade-insecure-requests");
  });

  it("attaches x-nonce and Content-Security-Policy in proxy()", () => {
    const req = new NextRequest("http://localhost:3000/");
    const res = proxy(req);
    const csp = res.headers.get("Content-Security-Policy");
    expect(csp).toBeTruthy();
    expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  });
});
