import { AppError } from "@/lib/shared/errors";

/** Domain error codes emitted by Breath Budget PM2.5 validation and model helpers. */
export type ModelErrorCode =
  | "INVALID_PM24_LENGTH"
  | "INVALID_PM24_VALUE"
  | "INVALID_DOSE_ARG"
  | "INVALID_WINDOW_LENGTH";

/** Typed error thrown when inputs to the Breath Budget engine are invalid. */
export class ModelError extends AppError<ModelErrorCode> {}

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
