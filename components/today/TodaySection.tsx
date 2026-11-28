import { ExplainPanel } from "@/components/today/ExplainPanel";
import { TodayCard } from "@/components/today/TodayCard";
import { WindowOracle } from "@/components/today/WindowOracle";
import type { AirState } from "@/hooks/useAirData";
import type { ExplainState } from "@/hooks/useExplain";
import type { HouseholdProfile } from "@/lib/model/household";
import type { HouseholdType } from "@/lib/schemas/domain";

interface TodaySectionProps {
  readonly air: AirState;
  readonly profile: HouseholdProfile;
  readonly household: HouseholdType;
  readonly windowLength: number;
  readonly onWindowLengthChange: (hours: number) => void;
  readonly explainState: ExplainState;
  readonly onExplain: () => void;
}

/** Section 01 combining location/routine context, 24h chart, Window Oracle, and AI summary. */
export function TodaySection({
  air,
  profile,
  windowLength,
  onWindowLengthChange,
  explainState,
  onExplain,
}: TodaySectionProps) {
  return (
    <section className="today" id="today" aria-labelledby="todayH">
      <div className="wrap">
        <div className="head rv">
          <p className="eyebrow">01 · Today</p>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <span className="chip" id="locChip">
              Your location: {air.place}
            </span>
            <span className="chip" id="hhChip">
              Routine: {profile.label}
            </span>
          </div>
          <h2 id="todayH">
            The next 24 hours, in <em>{air.place}</em>.
          </h2>
          <p className="lede">
            Tailored to {profile.summary.toLowerCase()} Each bar is one hour of
            PM2.5. The white outline marks your best window outside.
          </p>
        </div>

        <div className="grid2">
          <TodayCard
            pm24={air.pm24}
            startHour={air.startHour}
            source={air.source}
            place={air.place}
            windowLength={windowLength}
            groundStation={air.groundStation}
          />
          <WindowOracle
            pm24={air.pm24}
            startHour={air.startHour}
            lengthHours={windowLength}
            onLengthHoursChange={onWindowLengthChange}
          />
        </div>

        <ExplainPanel state={explainState} onExplain={onExplain} />
      </div>
    </section>
  );
}
