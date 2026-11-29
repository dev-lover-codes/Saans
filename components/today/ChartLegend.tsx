import { BANDS } from "@/lib/model/constants";
import { cssVars } from "@/lib/ui/cssVars";

interface ChartLegendProps {
  readonly windowLength: number;
  readonly bestLabel: string;
}

/** Severity color key and highlighted outdoor window badge below {@link PmChart}. */
export function ChartLegend({ windowLength, bestLabel }: ChartLegendProps) {
  return (
    <div className="legend" aria-hidden="true">
      {BANDS.map((band) => (
        <span key={band.id}>
          <i style={cssVars({ "--swatch-color": band.color })} />
          {band.label}
        </span>
      ))}
      <span>
        <i className="legend__swatch--best" />
        Best {windowLength}h ({bestLabel})
      </span>
    </div>
  );
}
