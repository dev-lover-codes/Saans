import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useExplain } from "@/hooks/useExplain";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import { jsonResponse, mockFetchSequence } from "@/test/fixtures";

describe("useExplain", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("handles success and error states across /api/explain outcomes", async () => {
    mockFetchSequence([
      jsonResponse({ text: "Plain summary", usedAI: false }),
      jsonResponse({}, 429),
      jsonResponse({}, 500),
      jsonResponse({ invalid: true }),
      new Error("offline"),
    ]);

    const { result } = renderHook(() => useExplain());
    const params = {
      place: "Delhi",
      household: "default" as const,
      pm24: SAMPLE_PM24,
      startHour: 0,
    };

    const cases: ReadonlyArray<{ field: "text" | "error"; expected: string }> =
      [
        { field: "text", expected: "Plain summary" },
        { field: "error", expected: "Too many" },
        { field: "error", expected: "Could not build" },
        { field: "error", expected: "unexpected summary" },
        { field: "error", expected: "Could not reach" },
      ];

    for (const testCase of cases) {
      await act(async () => {
        await result.current.requestExplanation(params);
      });
      expect(result.current.explainState[testCase.field]).toContain(
        testCase.expected
      );
    }
  });
});
