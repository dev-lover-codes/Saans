"use client";

import { useEffect, useState } from "react";
import type {
  GroundStationInfo,
  LiveAqiInfo,
  WaqiInfo,
} from "@/hooks/useAirData";
import { BANDS } from "@/lib/model/constants";
import { bandFor, bestWindow, formatHourLabel } from "@/lib/model/windows";

interface TodayCardProps {
  readonly pm24: readonly number[];
  readonly startHour: number;
  readonly source: "Sample" | "Live";
  readonly place: string;
  readonly windowLength?: number;
  readonly groundStation?: GroundStationInfo;
  readonly liveAqi?: LiveAqiInfo;
  readonly waqi?: WaqiInfo;
}

/**
 * Dark glass 24-hour PM2.5 bar chart card with accessible text alternative,
 * expandable data table, and optional live ground-station / AQI check.
 */
export function TodayCard({
  pm24,
  startHour,
  source,
  place,
  windowLength = 2,
  groundStation,
  liveAqi,
  waqi,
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

  const maxVal = Math.max(...pm24, 1);
  const avgVal = pm24.reduce((a, b) => a + b, 0) / (pm24.length || 1);
  const safeWindowLen = Math.min(24, Math.max(1, Math.trunc(windowLength)));
  const bestWin = bestWindow(pm24, safeWindowLen);
  const bestStart = bestWin.start;
  const bestEnd = bestStart + safeWindowLen;
  const bestLabel = `${formatHourLabel(startHour + bestStart)}–${formatHourLabel(startHour + bestEnd)}`;
  const nowVal = pm24[0] ?? 0;

  return (
    <div className="card rv">
      <div className="statrow">
        <div className="stat">
          <b id="sNow">{Math.round(nowVal)}</b>
          <span>PM2.5 now (µg/m³)</span>
        </div>
        <div className="stat">
          <b id="sAvg">{Math.round(avgVal)}</b>
          <span>24h average</span>
        </div>
        <div className="stat">
          <b id="sSrc" style={{ fontSize: "20px", paddingTop: "12px" }}>
            {source}
          </b>
          <span id="sPlace">{place}</span>
        </div>
      </div>

      <div
        className={`chart${animateIn ? " in" : ""}`}
        id="chart"
        role="img"
        aria-label={`Bar chart of hourly PM2.5 for the next 24 hours in ${place}. Cleanest ${safeWindowLen}-hour window is ${bestLabel}. A table with the same values follows.`}
      >
        {pm24.map((v, i) => {
          const band = bandFor(v);
          const heightPct = Math.max(4, (v / maxVal) * 100);
          const hourStr = formatHourLabel(startHour + i);
          const isBest = i >= bestStart && i < bestEnd;
          return (
            <div
              key={`${i}-${hourStr}`}
              className={`bar${isBest ? " best" : ""}`}
              style={{
                height: `${heightPct}%`,
                background: band.color,
                transitionDelay: `${i * 18}ms`,
              }}
              title={`${hourStr}: ${Math.round(v)} µg/m³ (${band.label})${isBest ? " — best window" : ""}`}
            />
          );
        })}
      </div>

      <div className="axis" id="axis" aria-hidden="true">
        {pm24.map((_, i) => (
          <span key={i}>{i % 3 === 0 ? formatHourLabel(startHour + i) : ""}</span>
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
          Best {safeWindowLen}h ({bestLabel})
        </span>
      </div>

      {(waqi || liveAqi || groundStation) && (
        <div className="live-extras">
          {waqi && (
            <span>
              WAQI Station ({waqi.stationName}): AQI {waqi.aqi}
              {waqi.pm25Aqi !== null ? ` · PM2.5 AQI ${waqi.pm25Aqi}` : ""}
              {waqi.attributions.length > 0 && (
                <>
                  {" · "}
                  {waqi.attributions.map((attr, idx) => (
                    <span key={attr.url}>
                      {idx > 0 ? ", " : ""}
                      <a
                        href={attr.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ textDecoration: "underline", color: "#ffc58a" }}
                      >
                        {attr.name}
                      </a>
                    </span>
                  ))}
                </>
              )}
            </span>
          )}
          {liveAqi && (
            <span>
              Live AQI now (API Ninjas): {liveAqi.overallAqi}
              {liveAqi.pm25 !== null ? ` · PM2.5 ${liveAqi.pm25} µg/m³` : ""}
            </span>
          )}
          {groundStation && (
            <span>
              Nearest sensor ({groundStation.name}, {groundStation.distanceKm} km):{" "}
              {groundStation.value} µg/m³
            </span>
          )}
        </div>
      )}

      <details className="tbl">
        <summary>Show the same data as a table</summary>
        <table>
          <caption className="sr-only-offscreen">
            Hourly PM2.5 forecast in micrograms per cubic metre
          </caption>
          <thead>
            <tr>
              <th scope="col">Hour</th>
              <th scope="col">PM2.5 µg/m³</th>
              <th scope="col">Level</th>
            </tr>
          </thead>
          <tbody id="tbody">
            {pm24.map((v, i) => {
              const hourStr = formatHourLabel(startHour + i);
              return (
                <tr key={i}>
                  <td>{hourStr}</td>
                  <td>{Math.round(v)}</td>
                  <td>{bandFor(v).id}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
    </div>
  );
}
