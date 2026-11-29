"use client";

import { useEffect, useState, type RefObject } from "react";

/** State and helpers returned by {@link useDisclosure}. */
export interface UseDisclosureResult {
  readonly open: boolean;
  readonly toggle: () => void;
  readonly close: () => void;
}

/**
 * Manages accessible disclosure open/close state with Escape-to-close focus return
 * and outside-pointer dismissal within `containerRef`.
 */
export function useDisclosure(
  containerRef: RefObject<HTMLElement | null>,
  triggerRef: RefObject<HTMLElement | null>
): UseDisclosureResult {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (
        open &&
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onPointerDown);
    };
  }, [open, containerRef, triggerRef]);

  return {
    open,
    toggle: () => setOpen((prev) => !prev),
    close: () => setOpen(false),
  };
}
