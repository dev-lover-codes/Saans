"use client";

import { useEffect, useRef, useState } from "react";

/** Floating glass navigation bar with a shared morphing Explore dropdown. */
export function Nav() {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (
        open &&
        navRef.current &&
        event.target instanceof Node &&
        !navRef.current.contains(event.target)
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
  }, [open]);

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
          onClick={() => setOpen((prev) => !prev)}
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
        <div
          className={`nav__menu${open ? " nav__menu--open" : ""}`}
          id="nav-menu"
          role="region"
          aria-label="Explore Saans"
        >
          <a href="#today" onClick={() => setOpen(false)}>
            <b>Today&apos;s air</b>
            <span>Hour-by-hour PM2.5 and your best window</span>
          </a>
          <a href="#how" onClick={() => setOpen(false)}>
            <b>The Breath Budget</b>
            <span>How the numbers are worked out</span>
          </a>
          <a href="#story" onClick={() => setOpen(false)}>
            <b>Small swaps</b>
            <span>What each choice saves you</span>
          </a>
          <a href="#playbook" onClick={() => setOpen(false)}>
            <b>Home &amp; street playbook</b>
            <span>Free indoor hacks and clean-air routines</span>
          </a>
        </div>
      </nav>
    </header>
  );
}
