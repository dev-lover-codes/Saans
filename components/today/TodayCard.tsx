"use client";

import { useEffect, useState } from "react";
import { PmChart } from "@/components/today/PmChart";
import { PmTable } from "@/components/today/PmTable";
import { StatRow } from "@/components/today/StatRow";
import { bestWindow } from "@/lib/model/windows";
import type { GroundStation } from "@/lib/schemas/air";

const DEFAULT_WINDOW_LENGTH = 2;
const HOURS_PER_DAY = 24;

interface TodayCardProps {
  readonly pm24: readonly number[];
  readonly startHour: number;
  readonly source: "Sample" | "Live";
  readonly place: string;
  readonly windowLength?: number;
  readonly groundStation?: GroundStation;
}

/**
 * Dark glass 24-hour PM2.5 chart card combining stats, hourly bar chart,
 * optional OpenAQ ground-station reading, and an accessible data table.
 */
export function TodayCard({
  pm24,
  startHour,
  source,
  place,
  windowLength = DEFAULT_WINDOW_LENGTH,
  groundStation,
}: TodayCardProps) {
  const [animateIn, setAnimateIn] = useState(false);

  useEffect(() => {
    let innerId = 0;
    const outerId = window.requestAnimationFrame(() => {
      setAnimateIn(false);
      innerId = window.requestAnimationFrame(() => setAnimateIn(true));
    });
    return () => {
      window.cancelAnimationFrame(outerId);
      window.cancelAnimationFrame(innerId);
    };
  }, [pm24]);

  const avgVal = pm24.reduce((sum, val) => sum + val, 0) / (pm24.length || 1);
  const safeWindowLen = Math.min(
    HOURS_PER_DAY,
    Math.max(1, Math.trunc(windowLength))
  );
  const bestWin = bestWindow(pm24, safeWindowLen);

  return (
    <div className="card reveal">
      <StatRow
        nowPm={pm24[0] ?? 0}
        avgPm={avgVal}
        source={source}
        place={place}
      />

      <PmChart
        pm24={pm24}
        startHour={startHour}
        place={place}
        bestStart={bestWin.start}
        windowLength={safeWindowLen}
        animateIn={animateIn}
      />

      {groundStation && (
        <div className="live-extras">
          <span>
            Nearest sensor ({groundStation.name}, {groundStation.distanceKm}{" "}
            km): {groundStation.value} µg/m³
          </span>
        </div>
      )}

      <PmTable pm24={pm24} startHour={startHour} />
    </div>
  );
}
