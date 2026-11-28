import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSaansState } from "@/hooks/useSaansState";
import { mockMatchMedia } from "@/test/fixtures";

describe("useSaansState", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("computes swaps and reveals .rv elements when reducedMotion is active", () => {
    mockMatchMedia(true);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response("{}", { status: 500 })))
    );

    const div = document.createElement("div");
    div.className = "rv";
    document.body.appendChild(div);

    const { result } = renderHook(() => useSaansState());
    expect(result.current.swaps).toHaveLength(4);
    expect(div.classList.contains("in")).toBe(true);
    div.remove();
  });

  it("wires IntersectionObserver for .rv elements when reducedMotion is false", () => {
    mockMatchMedia(false);
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(
          private cb: (
            entries: Array<{ isIntersecting: boolean; target: Element }>
          ) => void
        ) {}
        observe(target: Element) {
          this.cb([{ isIntersecting: true, target }]);
        }
        unobserve() {}
        disconnect() {}
      }
    );

    const div = document.createElement("div");
    div.className = "rv";
    document.body.appendChild(div);

    renderHook(() => useSaansState());
    expect(div.classList.contains("in")).toBe(true);
    div.remove();
  });
});
