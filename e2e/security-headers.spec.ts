import { expect, test } from "@playwright/test";

test.describe("Production security headers & CSP compliance", () => {
  test("serves hardened security headers on HTML and API routes without CSP violations", async ({
    page,
    request,
  }) => {
    const violations: string[] = [];
    page.on("pageerror", (err) => violations.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (
        msg.type() === "error" ||
        /Content Security Policy/i.test(msg.text())
      ) {
        violations.push(`console(${msg.type()}): ${msg.text()}`);
      }
    });

    const docRes = await page.goto("/", { waitUntil: "networkidle" });
    expect(docRes).not.toBeNull();
    const docHeaders = docRes?.headers() ?? {};

    expect(docHeaders["x-content-type-options"]).toBe("nosniff");
    expect(docHeaders["x-frame-options"]).toBe("DENY");
    expect(docHeaders["referrer-policy"]).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(docHeaders["cross-origin-opener-policy"]).toBe("same-origin");
    expect(docHeaders["cross-origin-embedder-policy"]).toBe("require-corp");
    expect(docHeaders["cross-origin-resource-policy"]).toBe("same-origin");
    expect(docHeaders["x-permitted-cross-domain-policies"]).toBe("none");
    expect(docHeaders["content-security-policy"]).toMatch(
      /style-src 'self' 'nonce-[^']+'/
    );
    expect(docHeaders["content-security-policy"]).toContain(
      "style-src-attr 'unsafe-inline'"
    );
    expect(docHeaders["content-security-policy"]).not.toMatch(
      /style-src [^;]*'unsafe-inline'/
    );

    const apiErrRes = await request.get("/api/air?city=a");
    expect(apiErrRes.status()).toBe(400);
    const apiHeaders = apiErrRes.headers();
    expect(apiHeaders["content-security-policy"]).toBe(
      "default-src 'none'; frame-ancestors 'none'"
    );
    expect(apiHeaders["x-content-type-options"]).toBe("nosniff");
    expect(apiHeaders["cache-control"]).toBe("no-store");

    expect(violations).toEqual([]);
  });
});
