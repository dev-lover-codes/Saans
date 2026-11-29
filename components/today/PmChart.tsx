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
        className={`chart${animateIn ? " chart--animated" : ""}`}
        data-testid="pm-chart"
        role="img"
        aria-label={`Bar chart of hourly PM2.5 for the next 24 hours in ${place}. Cleanest ${windowLength}-hour window is ${bestLabel}. A table with the same values follows.`}
      >
        {pm24.map((pmValue, hourIndex) => {
          const band = bandFor(pmValue);
          const heightPct = Math.max(
            MIN_BAR_HEIGHT_PCT,
            (pmValue / maxVal) * PERCENT_SCALE
          );
          const hourStr = formatHourLabel(startHour + hourIndex);
          const isBest = hourIndex >= bestStart && hourIndex < bestEnd;
          return (
            <div
              key={`${hourIndex}-${hourStr}`}
              className={`bar${isBest ? " best" : ""}`}
              data-best={isBest ? "true" : undefined}
              style={{
                height: `${heightPct}%`,
                background: band.color,
                transitionDelay: `${hourIndex * BAR_STAGGER_MS}ms`,
              }}
              title={`${hourStr}: ${Math.round(pmValue)} µg/m³ (${band.label})${isBest ? " — best window" : ""}`}
            />
          );
        })}
      </div>

      <div className="axis" aria-hidden="true">
        {pm24.map((_, hourIndex) => (
          <span key={hourIndex}>
            {hourIndex % AXIS_TICK_STEP === 0
              ? formatHourLabel(startHour + hourIndex)
              : ""}
          </span>
        ))}
      </div>

      <div className="legend" aria-hidden="true">
        {BANDS.map((band) => (
          <span key={band.id}>
            <i style={{ background: band.color }} />
            {band.label}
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
