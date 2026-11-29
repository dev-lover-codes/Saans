import { bandFor, formatHourLabel } from "@/lib/model/windows";

interface PmTableProps {
  readonly pm24: readonly number[];
  readonly startHour: number;
}

/** Accessible tabular alternative for the 24-hour PM2.5 bar chart. */
export function PmTable({ pm24, startHour }: PmTableProps) {
  return (
    <details className="data-table">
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
        <tbody>
          {pm24.map((pmValue, hourIndex) => {
            const hourStr = formatHourLabel(startHour + hourIndex);
            return (
              <tr key={hourIndex}>
                <td>{hourStr}</td>
                <td>{Math.round(pmValue)}</td>
                <td>{bandFor(pmValue).id}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
  );
}
