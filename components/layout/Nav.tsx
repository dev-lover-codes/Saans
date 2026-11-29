"use client";

import { useRef } from "react";
import { NavDropdown } from "@/components/layout/NavDropdown";
import { useDisclosure } from "@/hooks/useDisclosure";

/** Floating glass navigation bar with a shared morphing Explore dropdown. */
export function Nav() {
  const navRef = useRef<HTMLElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const { open, toggle, close } = useDisclosure(navRef, buttonRef);

  return (
    <header className="nav" role="banner">
      <nav ref={navRef} className="nav__bar" aria-label="Main">
        <a className="logo" href="#top" aria-label="Saans home">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h8" />
          </svg>
          Saans
        </a>
        <button
          ref={buttonRef}
          type="button"
          className="nav__link"
          id="nav-menu-button"
          aria-expanded={open}
          aria-controls="nav-menu"
          onClick={toggle}
        >
          Explore
        </button>
        <a className="nav__link nav__link--desktop-only" href="#today">
          Today
        </a>
        <a className="nav__link nav__link--desktop-only" href="#how">
          How it works
        </a>
        <a className="nav__link nav__link--cta" href="#top-form">
          Check my city
        </a>
        <NavDropdown open={open} onSelect={close} />
      </nav>
    </header>
  );
}
