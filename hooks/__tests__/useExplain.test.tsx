import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useExplain } from "@/hooks/useExplain";
import { SAMPLE_PM24 } from "@/lib/model/constants";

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
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ invalid: true }), { status: 200 })
      )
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
    expect(result.current.explainState.error).toContain("unexpected summary");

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
