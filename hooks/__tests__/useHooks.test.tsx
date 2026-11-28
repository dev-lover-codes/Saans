import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useClock } from "@/hooks/useClock";
import { useExplain } from "@/hooks/useExplain";
import { useSaansState } from "@/hooks/useSaansState";
import { SAMPLE_PM24 } from "@/lib/model/constants";

describe("useClock", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("drives --k updates and notifies subscribers on animation frames", () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    const tickSpy = vi.fn();
    const { result, unmount } = renderHook(() => useClock(1));
    const unsubscribe = result.current.subscribe(tickSpy);

    act(() => {
      result.current.setTargetK(0);
    });
    act(() => {
      const cb = rafCallbacks.shift();
      cb?.(16);
    });

    expect(tickSpy).toHaveBeenCalled();
    expect(document.documentElement.style.getPropertyValue("--k")).not.toBe("");

    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    act(() => {
      const cb = rafCallbacks.shift();
      cb?.(32);
    });
    expect(tickSpy).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, "hidden", {
      value: false,
      configurable: true,
    });

    unsubscribe();
    unmount();
  });

  it("snaps --k immediately when prefers-reduced-motion matches", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    const tickSpy = vi.fn();
    const { result } = renderHook(() => useClock(0.6));
    result.current.subscribe(tickSpy);

    act(() => {
      result.current.setTargetK(0);
    });
    expect(document.documentElement.style.getPropertyValue("--k")).toBe(
      "0.000"
    );
    expect(result.current.reducedMotion).toBe(true);
  });
});

describe("useExplain", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("handles success, 429 rate limit, 500 error, and network failure", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ text: "Plain summary", usedAI: false }), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(new Response("{}", { status: 429 }))
      .mockResolvedValueOnce(new Response("{}", { status: 500 }))
      .mockRejectedValueOnce(new Error("offline"));

    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useExplain());

    await act(async () => {
      await result.current.requestExplanation({
        place: "Delhi",
        household: "default",
        pm24: SAMPLE_PM24,
        startHour: 0,
      });
    });
    expect(result.current.explainState.text).toBe("Plain summary");

    await act(async () => {
      await result.current.requestExplanation({
        place: "Delhi",
        household: "default",
        pm24: SAMPLE_PM24,
        startHour: 0,
      });
    });
    expect(result.current.explainState.error).toContain("Too many");

    await act(async () => {
      await result.current.requestExplanation({
        place: "Delhi",
        household: "default",
        pm24: SAMPLE_PM24,
        startHour: 0,
      });
    });
    expect(result.current.explainState.error).toContain("Could not build");

    await act(async () => {
      await result.current.requestExplanation({
        place: "Delhi",
        household: "default",
        pm24: SAMPLE_PM24,
        startHour: 0,
      });
    });
    expect(result.current.explainState.error).toContain("Could not reach");
  });
});

describe("useSaansState", () => {
  it("computes swaps and reveals .rv elements when reducedMotion is active", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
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
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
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
