"use client";

import { useState } from "react";
import { bestWindow, formatHourLabel } from "@/lib/model/windows";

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
  const [uncontrolledLength, setUncontrolledLength] = useState<number>(2);
  const lengthHours = controlledLength ?? uncontrolledLength;

  const win = bestWindow(pm24, lengthHours);
  const peakVal = Math.max(...pm24);
  const windowLabel = `${formatHourLabel(startHour + win.start)} – ${formatHourLabel(startHour + win.start + lengthHours)}`;

  const handleChange = (next: number) => {
    setUncontrolledLength(next);
    onLengthHoursChange?.(next);
  };

  return (
    <div className="oracle rv">
      <span className="chip" id="oChip">
        Window Oracle
      </span>
      <h3>Your best time outside</h3>
      <div className="big" id="oBig">
        {windowLabel}
      </div>
      <p id="oText" className="lede" style={{ fontSize: "16px" }}>
        Average PM2.5 in that window is about {Math.round(win.mean)} µg/m³,
        compared with a day-peak of {Math.round(peakVal)}.
      </p>
      <label htmlFor="oLen">How long do you need outside?</label>
      <select
        id="oLen"
        value={lengthHours}
        onChange={(e) =>
          handleChange(Number.parseInt(e.target.value, 10) || 2)
        }
      >
        <option value={1}>1 hour (walk, errand)</option>
        <option value={2}>2 hours (school run + play)</option>
        <option value={3}>3 hours (market, outing)</option>
      </select>
      <p className="note">
        Education only. Not medical advice. People with asthma, heart or lung
        conditions should follow their doctor&apos;s advice.
      </p>
    </div>
  );
}
