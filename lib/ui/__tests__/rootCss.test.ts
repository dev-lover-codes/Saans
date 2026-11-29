import { describe, expect, it, vi } from "vitest";
import { setRootCssVariable } from "@/lib/ui/rootCss";

describe("setRootCssVariable", () => {
  it("sets a custom property on document.documentElement", () => {
    setRootCssVariable("--smog-level", "0.420");
    expect(
      document.documentElement.style.getPropertyValue("--smog-level")
    ).toBe("0.420");
  });

  it("no-ops safely when document is unavailable", () => {
    vi.stubGlobal("document", undefined);
    try {
      expect(() => setRootCssVariable("--smog-level", "0.500")).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
