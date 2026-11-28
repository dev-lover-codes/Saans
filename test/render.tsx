import { render, type RenderOptions } from "@testing-library/react";
import type { ReactElement } from "react";

/** Shared component render entrypoint for React Testing Library unit tests. */
export function renderSaans(
  ui: ReactElement,
  options?: Omit<RenderOptions, "queries">
) {
  return render(ui, options);
}
