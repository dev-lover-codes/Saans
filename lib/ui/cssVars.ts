import type { CSSProperties } from "react";

/** Allowed typed CSS custom property keys passed via React `style` attributes. */
export type CssVarName =
  | "--bar-height"
  | "--bar-color"
  | "--bar-delay"
  | "--char-delay"
  | "--story-progress"
  | "--swatch-color";

type CssVarRecord = Partial<Record<CssVarName, string>>;

declare module "react" {
  interface CSSProperties {
    "--bar-height"?: string;
    "--bar-color"?: string;
    "--bar-delay"?: string;
    "--char-delay"?: string;
    "--story-progress"?: string;
    "--swatch-color"?: string;
  }
}

/** Builds a typed `CSSProperties` map for approved Saans CSS custom properties. */
export function cssVars(vars: CssVarRecord): CSSProperties {
  return vars;
}
