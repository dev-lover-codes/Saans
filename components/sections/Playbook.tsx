import {
  impactForSwap,
  PLAYBOOK_TIPS,
  type PlaybookTip,
} from "@/lib/content/tips";
import type { SwapResult } from "@/lib/schemas/domain";

interface PlaybookProps {
  readonly swaps: readonly SwapResult[];
  readonly place: string;
  readonly householdLabel: string;
}

const GROUPS: readonly PlaybookTip["group"][] = [
  "Indoor air hacks",
  "Low-emission daily routines",
  "Sustainable alternatives",
];

/**
 * Practical free-first indoor air hacks, low-emission daily routines, and
 * sustainable alternatives, each tagged with a model-derived impact tier.
 */
export function Playbook({ swaps, place, householdLabel }: PlaybookProps) {
  return (
    <section
      className="playbook"
      id="playbook"
      aria-labelledby="playbook-heading"
    >
      <div className="wrap">
        <div className="head reveal">
          <p className="eyebrow">04 · Home &amp; street playbook</p>
          <h2 id="playbook-heading">Practical hacks and cleaner habits.</h2>
          <p className="lede">
            Free steps come first for {place} ({householdLabel.toLowerCase()}).
            Each tip shows its model-computed effect size and why it helps.
          </p>
        </div>

        <div className="pgrid">
          {GROUPS.map((groupName) => (
            <div key={groupName} className="pgroup reveal">
              <h3>{groupName}</h3>
              {PLAYBOOK_TIPS.filter((tip) => tip.group === groupName).map(
                (tip) => {
                  const tier = impactForSwap(swaps, tip.relatedSwap);
                  const linked = swaps.find(
                    (swap) => swap.id === tip.relatedSwap
                  );
                  return (
                    <article key={tip.id} className="ptip">
                      <div className="ptip-head">
                        <h3 className="ptip__title">{tip.title}</h3>
                        <span className="chip">{tier} impact</span>
                      </div>
                      <p>{tip.detail}</p>
                      {linked?.why && <p className="note">{linked.why}</p>}
                      {tip.safetyNote && (
                        <p className="ptip-safety">{tip.safetyNote}</p>
                      )}
                    </article>
                  );
                }
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
