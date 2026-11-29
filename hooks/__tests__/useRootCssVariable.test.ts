import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useRootCssVariable } from "@/hooks/useRootCssVariable";

describe("useRootCssVariable", () => {
  it("updates the root CSS variable whenever value changes", () => {
    const { rerender } = renderHook(
      ({ value }) => useRootCssVariable("--story-clear-level", value),
      { initialProps: { value: "0.250" } }
    );

    expect(
      document.documentElement.style.getPropertyValue("--story-clear-level")
    ).toBe("0.250");

    rerender({ value: "0.850" });
    expect(
      document.documentElement.style.getPropertyValue("--story-clear-level")
    ).toBe("0.850");
  });
});
