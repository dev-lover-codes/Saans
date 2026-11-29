import { describe, expect, it } from "vitest";
import { airReducer, INITIAL_AIR_STATE } from "@/lib/state/airReducer";
import { SAMPLE_AIR_PAYLOAD } from "@/test/fixtures";

describe("airReducer", () => {
  it("transitions cleanly across SEARCH_START, SEARCH_SUCCESS, and SEARCH_ERROR", () => {
    const loading = airReducer(INITIAL_AIR_STATE, {
      type: "SEARCH_START",
      city: "Delhi",
    });
    expect(loading.loading).toBe(true);
    expect(loading.statusWarn).toBe(false);
    expect(loading.statusMessage).toContain("Delhi");

    const live = airReducer(loading, {
      type: "SEARCH_SUCCESS",
      data: SAMPLE_AIR_PAYLOAD,
      displayPlace: "Delhi, India",
    });
    expect(live.loading).toBe(false);
    expect(live.source).toBe("Live");
    expect(live.place).toBe("Delhi, India");

    const failed = airReducer(live, {
      type: "SEARCH_ERROR",
      message: "Network offline",
    });
    expect(failed.loading).toBe(false);
    expect(failed.statusWarn).toBe(true);
    expect(failed.statusMessage).toBe("Network offline");
  });
});
