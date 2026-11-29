"use client";

interface SkyToggleProps {
  readonly isClear: boolean;
  readonly onSmogLevelChange: (level: number) => void;
}

/** Accessible Clear-day / Smog-day toggle group driving the hero fog state. */
export function SkyToggle({ isClear, onSmogLevelChange }: SkyToggleProps) {
  return (
    <div className="toggle" role="group" aria-label="Preview the sky">
      <button
        type="button"
        aria-pressed={isClear}
        onClick={() => onSmogLevelChange(0)}
      >
        Clear day
      </button>
      <button
        type="button"
        aria-pressed={!isClear}
        onClick={() => onSmogLevelChange(1)}
      >
        Smog day
      </button>
    </div>
  );
}
