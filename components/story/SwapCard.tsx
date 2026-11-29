import type { SwapResult } from "@/lib/schemas/domain";

interface SwapCardProps {
  readonly swap: SwapResult;
  readonly visible: boolean;
}

/** Glass card showing a single swap's ±25% microgram saving and plain-English reason. */
export function SwapCard({ swap, visible }: SwapCardProps) {
  return (
    <div
      className={`swap-card${visible ? " swap-card--visible" : ""}`}
      data-testid="swap-story-card"
    >
      <h3 className="swap-card__title">{swap.title}</h3>
      <div className="swap-card__saving">
        &minus;{swap.low}–{swap.high}
      </div>
      <div className="swap-card__unit">
        µg of PM2.5 breathed, per day (±25%)
      </div>
      <p>{swap.description}</p>
      {swap.why && <p className="swap-card__why">{swap.why}</p>}
    </div>
  );
}
