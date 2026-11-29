interface StatRowProps {
  readonly nowPm: number;
  readonly avgPm: number;
  readonly source: "Sample" | "Live";
  readonly place: string;
}

/** Displays current PM2.5, 24h average, and active location/source inside TodayCard. */
export function StatRow({ nowPm, avgPm, source, place }: StatRowProps) {
  return (
    <div className="statrow">
      <div className="stat">
        <b>{Math.round(nowPm)}</b>
        <span>PM2.5 now (µg/m³)</span>
      </div>
      <div className="stat">
        <b>{Math.round(avgPm)}</b>
        <span>24h average</span>
      </div>
      <div className="stat">
        <b
          data-testid="status-source"
          style={{ fontSize: "20px", paddingTop: "12px" }}
        >
          {source}
        </b>
        <span data-testid="status-place">{place}</span>
      </div>
    </div>
  );
}
