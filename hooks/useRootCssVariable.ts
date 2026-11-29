"use client";

import { useEffect } from "react";
import { setRootCssVariable, type RootCssVarName } from "@/lib/ui/rootCss";

/** Synchronizes a runtime CSS custom property on `document.documentElement`. */
export function useRootCssVariable(name: RootCssVarName, value: string): void {
  useEffect(() => {
    setRootCssVariable(name, value);
  }, [name, value]);
}
