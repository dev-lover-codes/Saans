import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useClock } from "@/hooks/useClock";
import { mockMatchMedia } from "@/test/fixtures";

describe("useClock", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("drives --smog-level updates and notifies subscribers on visible animation frames", () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    mockMatchMedia(false);

    const tickSpy = vi.fn();
    const { result, unmount } = renderHook(() => useClock(1));
    const unsubscribe = result.current.subscribe(tickSpy);

    act(() => {
      result.current.setTargetSmogLevel(0);
    });
    act(() => {
      rafCallbacks.shift()?.(16);
    });

    expect(tickSpy).toHaveBeenCalled();
    expect(
      document.documentElement.style.getPropertyValue("--smog-level")
    ).not.toBe("");

    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    act(() => {
      rafCallbacks.shift()?.(32);
    });
    expect(tickSpy).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, "hidden", {
      value: false,
      configurable: true,
    });

    unsubscribe();
    unmount();
  });

  it("snaps --smog-level immediately when prefers-reduced-motion matches", () => {
    mockMatchMedia(true);

    const tickSpy = vi.fn();
    const { result } = renderHook(() => useClock(0.6));
    result.current.subscribe(tickSpy);

    act(() => {
      result.current.setTargetSmogLevel(0);
    });
    expect(
      document.documentElement.style.getPropertyValue("--smog-level")
    ).toBe("0.000");
    expect(result.current.reducedMotion).toBe(true);
  });
});
