"use client";

const EXPLORE_ITEMS = [
  {
    href: "#today",
    title: "Today's air",
    subtitle: "Hour-by-hour PM2.5 and your best window",
  },
  {
    href: "#how",
    title: "The Breath Budget",
    subtitle: "How the numbers are worked out",
  },
  {
    href: "#story",
    title: "Small swaps",
    subtitle: "What each choice saves you",
  },
  {
    href: "#playbook",
    title: "Home & street playbook",
    subtitle: "Free indoor hacks and clean-air routines",
  },
] as const;

interface NavDropdownProps {
  readonly open: boolean;
  readonly onSelect: () => void;
}

/** Shared Explore navigation dropdown panel rendered inside {@link Nav}. */
export function NavDropdown({ open, onSelect }: NavDropdownProps) {
  return (
    <div
      className={`nav__menu${open ? " nav__menu--open" : ""}`}
      id="nav-menu"
      role="region"
      aria-label="Explore Saans"
    >
      {EXPLORE_ITEMS.map((item) => (
        <a key={item.href} href={item.href} onClick={onSelect}>
          <b>{item.title}</b>
          <span>{item.subtitle}</span>
        </a>
      ))}
    </div>
  );
}
