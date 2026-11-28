/** Typed error thrown when inputs to the Breath Budget engine are invalid. */
export class ModelError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ModelError";
    this.code = code;
  }
}

/** Validates that a PM2.5 series has exactly 24 finite non-negative numbers. */
export function assertValidPm24(pm24: readonly number[]): void {
  const maybeArray: unknown = pm24;
  if (!Array.isArray(maybeArray) || maybeArray.length !== 24) {
    throw new ModelError(
      "INVALID_PM24_LENGTH",
      `Expected 24 hourly PM2.5 values, received ${Array.isArray(maybeArray) ? maybeArray.length : "non-array"}.`
    );
  }
  for (let i = 0; i < pm24.length; i++) {
    const val = pm24[i];
    if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
      throw new ModelError(
        "INVALID_PM24_VALUE",
        `PM2.5 value at hour ${i} must be a finite non-negative number.`
      );
    }
  }
}
