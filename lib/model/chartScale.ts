import { bandFor, formatHourLabel } from "@/lib/model/windows";

const BAR_STAGGER_MS = 18;
const MIN_BAR_HEIGHT_PCT = 4;
const PERCENT_SCALE = 100;
const AXIS_TICK_STEP = 3;

/** Precomputed display metrics for one hourly bar in {@link PmChart}. */
export interface ScaledBar {
  readonly key: string;
  readonly isBest: boolean;
  readonly heightCss: string;
  readonly color: string;
  readonly delayCss: string;
  readonly title: string;
}

/** Complete view model produced by {@link buildPmChartModel}. */
export interface PmChartModel {
  readonly bars: readonly ScaledBar[];
  readonly axisLabels: readonly string[];
  readonly bestLabel: string;
}

/** Precomputes normalized bar heights, colors, delays, axis ticks, and best-window label. */
export function buildPmChartModel(
  pm24: readonly number[],
  startHour: number,
  bestStart: number,
  windowLength: number
): PmChartModel {
  const maxVal = Math.max(...pm24, 1);
  const bestEnd = bestStart + windowLength;
  const bestLabel = `${formatHourLabel(startHour + bestStart)}–${formatHourLabel(startHour + bestEnd)}`;

  const bars = pm24.map((pmValue, hourIndex): ScaledBar => {
    const band = bandFor(pmValue);
    const heightPct = Math.max(
      MIN_BAR_HEIGHT_PCT,
      (pmValue / maxVal) * PERCENT_SCALE
    );
    const hourStr = formatHourLabel(startHour + hourIndex);
    const isBest = hourIndex >= bestStart && hourIndex < bestEnd;
    return {
      key: `${hourIndex}-${hourStr}`,
      isBest,
      heightCss: `${heightPct}%`,
      color: band.color,
      delayCss: `${hourIndex * BAR_STAGGER_MS}ms`,
      title: `${hourStr}: ${Math.round(pmValue)} µg/m³ (${band.label})${isBest ? " — best window" : ""}`,
    };
  });

  const axisLabels = pm24.map((_, hourIndex) =>
    hourIndex % AXIS_TICK_STEP === 0
      ? formatHourLabel(startHour + hourIndex)
      : ""
  );

  return { bars, axisLabels, bestLabel };
}
