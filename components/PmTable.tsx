import { bandFor, formatHourLabel } from "@/lib/model/windows";

interface PmTableProps {
  readonly pm24: readonly number[];
  readonly startHour: number;
}

/** Accessible tabular alternative for the 24-hour PM2.5 bar chart. */
export function PmTable({ pm24, startHour }: PmTableProps) {
  return (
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
  );
}
