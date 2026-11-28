import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getServerEnv } from "@/lib/server/env";

describe("getServerEnv", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("defaults AI_MODE to mock and GEMINI_MODEL to gemini-2.5-flash when unset", () => {
    delete process.env.AI_MODE;
    delete process.env.GEMINI_MODEL;
    delete process.env.GEMINI_API_KEY;
    const env = getServerEnv();
    expect(env.AI_MODE).toBe("mock");
    expect(env.GEMINI_MODEL).toBe("gemini-2.5-flash");
    expect(env.GEMINI_API_KEY).toBeUndefined();
  });

  it("treats blank env strings as unset and parses valid live values", () => {
    process.env.AI_MODE = "live";
    process.env.GEMINI_API_KEY = "  key-123  ";
    process.env.GEMINI_MODEL = "   ";
    const env = getServerEnv();
    expect(env.AI_MODE).toBe("live");
    expect(env.GEMINI_API_KEY).toBe("key-123");
    expect(env.GEMINI_MODEL).toBe("gemini-2.5-flash");
  });

  it("throws a descriptive error when AI_MODE is invalid", () => {
    process.env.AI_MODE = "invalid-mode";
    expect(() => getServerEnv()).toThrow("Invalid server environment");
  });
});
