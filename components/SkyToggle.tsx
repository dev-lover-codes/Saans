"use client";

interface SkyToggleProps {
  readonly isClear: boolean;
  readonly onSkyChange: (k: number) => void;
}

/** Accessible Clear-day / Smog-day toggle group driving the hero fog state. */
export function SkyToggle({ isClear, onSkyChange }: SkyToggleProps) {
  return (
    <div className="toggle" role="group" aria-label="Preview the sky">
      <button
        type="button"
        id="tClear"
        aria-pressed={isClear}
        onClick={() => onSkyChange(0)}
      >
        Clear day
      </button>
      <button
        type="button"
        id="tSmog"
        aria-pressed={!isClear}
        onClick={() => onSkyChange(1)}
      >
        Smog day
      </button>
    </div>
  );
}
