/** Supported root-level CSS custom properties updated dynamically at runtime. */
export type RootCssVarName = "--smog-level" | "--story-clear-level";

/** Writes a runtime CSS custom property onto `document.documentElement`. */
export function setRootCssVariable(name: RootCssVarName, value: string): void {
  if (typeof document === "undefined") return;
  document.documentElement.style.setProperty(name, value);
}
