import { ExplainPanel } from "@/components/today/ExplainPanel";
import { TodayCard } from "@/components/today/TodayCard";
import { WindowOracle } from "@/components/today/WindowOracle";
import type { AirState } from "@/hooks/useAirData";
import type { ExplainState } from "@/hooks/useExplain";
import type { HouseholdProfile } from "@/lib/model/household";

/** Window duration state and setter for {@link TodaySection}. */
export interface TodayWindowProps {
  readonly lengthHours: number;
  readonly onLengthHoursChange: (hours: number) => void;
}

/** Explanation status and trigger handler for {@link TodaySection}. */
export interface TodayExplainProps {
  readonly state: ExplainState;
  readonly onExplain: () => void;
}

interface TodaySectionProps {
  readonly air: AirState;
  readonly profile: HouseholdProfile;
  readonly windowControl: TodayWindowProps;
  readonly explain: TodayExplainProps;
}

/** Section 01 combining location/routine context, 24h chart, Window Oracle, and AI summary. */
export function TodaySection({
  air,
  profile,
  windowControl,
  explain,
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
            windowLength={windowControl.lengthHours}
            groundStation={air.groundStation}
          />
          <WindowOracle
            pm24={air.pm24}
            startHour={air.startHour}
            lengthHours={windowControl.lengthHours}
            onLengthHoursChange={windowControl.onLengthHoursChange}
          />
        </div>

        <ExplainPanel state={explain.state} onExplain={explain.onExplain} />
      </div>
    </section>
  );
}
