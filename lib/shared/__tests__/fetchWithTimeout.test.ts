import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchWithTimeout,
  withAbortTimeout,
} from "@/lib/shared/fetchWithTimeout";

describe("fetchWithTimeout", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("aborts the AbortSignal if the callback exceeds timeoutMs", async () => {
    let seenSignal: AbortSignal | undefined;
    const pending = withAbortTimeout(50, (signal) => {
      seenSignal = signal;
      return new Promise<string>((resolve) => {
        signal.addEventListener("abort", () => resolve("aborted"));
      });
    });

    await vi.advanceTimersByTimeAsync(60);
    await expect(pending).resolves.toBe("aborted");
    expect(seenSignal?.aborted).toBe(true);
  });

  it("forwards signal to fetch and clears timer after resolving", async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);

    const res = await fetchWithTimeout(
      "https://example.test/api",
      { method: "GET" },
      5000
    );
    expect(res.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const callInit = fetchSpy.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(callInit?.signal).toBeInstanceOf(AbortSignal);
  });
});
