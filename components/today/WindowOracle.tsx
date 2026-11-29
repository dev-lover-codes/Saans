"use client";

import { useState } from "react";
import { bestWindow, formatHourLabel } from "@/lib/model/windows";

const DEFAULT_WINDOW_HOURS = 2;
const DECIMAL_RADIX = 10;

const WINDOW_OPTIONS = [
  { hours: 1, label: "1 hour (walk, errand)" },
  { hours: 2, label: "2 hours (school run + play)" },
  { hours: 3, label: "3 hours (market, outing)" },
] as const;

interface WindowOracleProps {
  readonly pm24: readonly number[];
  readonly startHour: number;
  readonly lengthHours?: number;
  readonly onLengthHoursChange?: (hours: number) => void;
}

/** Recommends the cleanest 1-, 2-, or 3-hour outdoor window for the day. */
export function WindowOracle({
  pm24,
  startHour,
  lengthHours: controlledLength,
  onLengthHoursChange,
}: WindowOracleProps) {
  const [uncontrolledLength, setUncontrolledLength] =
    useState<number>(DEFAULT_WINDOW_HOURS);
  const lengthHours = controlledLength ?? uncontrolledLength;

  const win = bestWindow(pm24, lengthHours);
  const peakVal = Math.max(...pm24);
  const windowLabel = `${formatHourLabel(startHour + win.start)} – ${formatHourLabel(startHour + win.start + lengthHours)}`;

  const handleChange = (next: number) => {
    setUncontrolledLength(next);
    onLengthHoursChange?.(next);
  };

  return (
    <div className="oracle reveal">
      <span className="chip">Window Oracle</span>
      <h3>Your best time outside</h3>
      <div className="oracle__window" data-testid="oracle-window">
        {windowLabel}
      </div>
      <p className="lede" style={{ fontSize: "16px" }}>
        Average PM2.5 in that window is about {Math.round(win.mean)} µg/m³,
        compared with a day-peak of {Math.round(peakVal)}.
      </p>
      <label htmlFor="oracle-length">How long do you need outside?</label>
      <select
        id="oracle-length"
        value={lengthHours}
        onChange={(e) =>
          handleChange(
            Number.parseInt(e.target.value, DECIMAL_RADIX) ||
              DEFAULT_WINDOW_HOURS
          )
        }
      >
        {WINDOW_OPTIONS.map((opt) => (
          <option key={opt.hours} value={opt.hours}>
            {opt.label}
          </option>
        ))}
      </select>
      <p className="note">
        Education only. Not medical advice. People with asthma, heart or lung
        conditions should follow their doctor&apos;s advice.
      </p>
    </div>
  );
}
