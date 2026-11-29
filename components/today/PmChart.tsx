"use client";

import { ChartLegend } from "@/components/today/ChartLegend";
import { buildPmChartModel } from "@/lib/model/chartScale";
import { cssVars } from "@/lib/ui/cssVars";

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
  const { bars, axisLabels, bestLabel } = buildPmChartModel(
    pm24,
    startHour,
    bestStart,
    windowLength
  );

  return (
    <>
      <div
        className={`chart${animateIn ? " chart--animated" : ""}`}
        data-testid="pm-chart"
        role="img"
        aria-label={`Bar chart of hourly PM2.5 for the next 24 hours in ${place}. Cleanest ${windowLength}-hour window is ${bestLabel}. A table with the same values follows.`}
      >
        {bars.map((bar) => (
          <div
            key={bar.key}
            className={`bar${bar.isBest ? " best" : ""}`}
            data-best={bar.isBest ? "true" : undefined}
            style={cssVars({
              "--bar-height": bar.heightCss,
              "--bar-color": bar.color,
              "--bar-delay": bar.delayCss,
            })}
            title={bar.title}
          />
        ))}
      </div>
      <div className="axis" aria-hidden="true">
        {axisLabels.map((label, hourIndex) => (
          <span key={hourIndex}>{label}</span>
        ))}
      </div>
      <ChartLegend windowLength={windowLength} bestLabel={bestLabel} />
    </>
  );
}
