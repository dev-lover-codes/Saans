import { beforeEach, describe, expect, it } from "vitest";
import { loadPrefs, savePrefs } from "@/lib/client/storage";

describe("localStorage prefs wrapper", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("returns default prefs when storage is empty or corrupted", () => {
    expect(loadPrefs()).toEqual({ household: "default" });

    window.localStorage.setItem("saans.prefs.v1", "{bad-json");
    expect(loadPrefs()).toEqual({ household: "default" });

    window.localStorage.setItem(
      "saans.prefs.v1",
      JSON.stringify({ household: "invalid-role", extra: true })
    );
    expect(loadPrefs()).toEqual({ household: "default" });
  });

  it("saves and reloads valid city and household", () => {
    savePrefs({ city: "Delhi", household: "school-family" });
    expect(loadPrefs()).toEqual({
      city: "Delhi",
      household: "school-family",
    });
  });

  it("ignores invalid saves", () => {
    savePrefs({ city: "X", household: "default" });
    expect(window.localStorage.getItem("saans.prefs.v1")).toBeNull();
  });
});
