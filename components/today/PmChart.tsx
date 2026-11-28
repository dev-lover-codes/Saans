"use client";

import { BANDS } from "@/lib/model/constants";
import { bandFor, formatHourLabel } from "@/lib/model/windows";

const BAR_STAGGER_MS = 18;
const MIN_BAR_HEIGHT_PCT = 4;
const PERCENT_SCALE = 100;
const AXIS_TICK_STEP = 3;

interface PmChartProps {
  readonly pm24: readonly number[];
  readonly startHour: number;
  readonly place: string;
  readonly bestStart: number;
  readonly windowLength: number;
  readonly animateIn: boolean;
}

/** Renders the 24 hourly PM2.5 bars, axis ticks, and severity legend. */
export function PmChart({
  pm24,
  startHour,
  place,
  bestStart,
  windowLength,
  animateIn,
}: PmChartProps) {
  const maxVal = Math.max(...pm24, 1);
  const bestEnd = bestStart + windowLength;
  const bestLabel = `${formatHourLabel(startHour + bestStart)}–${formatHourLabel(startHour + bestEnd)}`;

  return (
    <>
      <div
        className={`chart${animateIn ? " in" : ""}`}
        id="chart"
        role="img"
        aria-label={`Bar chart of hourly PM2.5 for the next 24 hours in ${place}. Cleanest ${windowLength}-hour window is ${bestLabel}. A table with the same values follows.`}
      >
        {pm24.map((v, i) => {
          const band = bandFor(v);
          const heightPct = Math.max(
            MIN_BAR_HEIGHT_PCT,
            (v / maxVal) * PERCENT_SCALE
          );
          const hourStr = formatHourLabel(startHour + i);
          const isBest = i >= bestStart && i < bestEnd;
          return (
            <div
              key={`${i}-${hourStr}`}
              className={`bar${isBest ? " best" : ""}`}
              style={{
                height: `${heightPct}%`,
                background: band.color,
                transitionDelay: `${i * BAR_STAGGER_MS}ms`,
              }}
              title={`${hourStr}: ${Math.round(v)} µg/m³ (${band.label})${isBest ? " — best window" : ""}`}
            />
          );
        })}
      </div>

      <div className="axis" id="axis" aria-hidden="true">
        {pm24.map((_, i) => (
          <span key={i}>
            {i % AXIS_TICK_STEP === 0 ? formatHourLabel(startHour + i) : ""}
          </span>
        ))}
      </div>

      <div className="legend" aria-hidden="true">
        {BANDS.map((b) => (
          <span key={b.id}>
            <i style={{ background: b.color }} />
            {b.label}
          </span>
        ))}
        <span>
          <i
            style={{
              background: "transparent",
              border: "2px solid #fff",
            }}
          />
          Best {windowLength}h ({bestLabel})
        </span>
      </div>
    </>
  );
}
