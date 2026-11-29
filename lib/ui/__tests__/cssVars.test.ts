import { describe, expect, it } from "vitest";
import { cssVars } from "@/lib/ui/cssVars";

describe("cssVars", () => {
  it("returns the provided typed CSS custom properties without mutation", () => {
    const vars = cssVars({
      "--bar-height": "55%",
      "--bar-color": "#8fc3a0",
      "--bar-delay": "24ms",
    });
    expect(vars).toEqual({
      "--bar-height": "55%",
      "--bar-color": "#8fc3a0",
      "--bar-delay": "24ms",
    });
  });
});
