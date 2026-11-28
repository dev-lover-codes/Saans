import { z } from "zod";
import {
  SwapIdSchema,
  type SwapId,
  type SwapResult,
} from "@/lib/schemas/domain";

/** Playbook tip section category enum. */
export const PlaybookGroupSchema = z.enum([
  "Indoor air hacks",
  "Low-emission daily routines",
  "Sustainable alternatives",
]);

/** Schema validating static clean-air playbook tips. */
export const PlaybookTipSchema = z.strictObject({
  id: z.string().min(1).max(64),
  group: PlaybookGroupSchema,
  title: z.string().min(3).max(80),
  detail: z.string().min(10).max(200),
  relatedSwap: SwapIdSchema,
  freeFirst: z.boolean(),
  safetyNote: z.string().max(180).optional(),
});

/** Validated clean-air playbook tip entry. */
export type PlaybookTip = z.infer<typeof PlaybookTipSchema>;

const RAW_TIPS: PlaybookTip[] = [
  {
    id: "seal-gaps",
    group: "Indoor air hacks",
    title: "Seal door gaps with a rolled towel",
    detail:
      "During peak hours, a damp or rolled towel under outer doors cuts smoky drafts for free.",
    relatedSwap: "closeAtPeak",
    freeFirst: true,
  },
  {
    id: "exhaust-cooking",
    group: "Indoor air hacks",
    title: "Cook with the exhaust fan or cross-vent",
    detail:
      "Frying adds indoor PM2.5 quickly; run the exhaust vent while cooking, then shut windows again.",
    relatedSwap: "closeAtPeak",
    freeFirst: true,
  },
  {
    id: "damp-mop",
    group: "Indoor air hacks",
    title: "Damp-mop instead of dry sweeping",
    detail:
      "Dry brooms kick settled dust back into breathing height. A wet cloth cleans without plumes.",
    relatedSwap: "purifier",
    freeFirst: true,
  },
  {
    id: "clean-room",
    group: "Indoor air hacks",
    title: "Make one sleeping clean room",
    detail:
      "Keep one bedroom closed with a purifier or DIY box-fan filter so lungs recover overnight.",
    relatedSwap: "purifier",
    freeFirst: false,
    safetyNote:
      "⚠️ Safety: never leave a DIY fan unattended, and follow the filter and fan maker's instructions.",
  },
  {
    id: "shift-exercise",
    group: "Low-emission daily routines",
    title: "Move hard exercise indoors on severe days",
    detail:
      "Fast breathing pulls more PM2.5 deep into lungs; swap outdoor runs for indoor stretches on peaks.",
    relatedSwap: "shiftWalk",
    freeFirst: true,
  },
  {
    id: "quiet-lanes",
    group: "Low-emission daily routines",
    title: "Walk lanes away from main roads",
    detail:
      "Side streets one block off traffic carry noticeably lower tailpipe dust than highway footpaths.",
    relatedSwap: "shiftWalk",
    freeFirst: true,
  },
  {
    id: "carpool-transit",
    group: "Sustainable alternatives",
    title: "Bus, metro, or cycle for short trips",
    detail:
      "Sharing the school run or taking metro/cycle instead of a two-wheeler cuts tailpipe exhaust.",
    relatedSwap: "mask",
    freeFirst: true,
  },
  {
    id: "no-burning-clean-fuel",
    group: "Sustainable alternatives",
    title: "Use LPG or induction — never burn waste",
    detail:
      "Burning dry leaves or solid fuel spikes local winter smog. Use clean cooking fuel instead.",
    relatedSwap: "closeAtPeak",
    freeFirst: true,
  },
];

/** Schema-verified static list of practical home and street clean-air tips. */
export const PLAYBOOK_TIPS: readonly PlaybookTip[] = z
  .array(PlaybookTipSchema)
  .max(20)
  .parse(RAW_TIPS);

/** Relative qualitative impact badge derived from the dose model. */
export type ImpactTier = "small" | "medium" | "large";

/**
 * Derives an honest "small / medium / large" effect tier for a tip directly
 * from the model-computed SwapResult for its linked swap.
 */
export function impactForSwap(
  swaps: readonly SwapResult[],
  swapId: SwapId
): ImpactTier {
  const match = swaps.find((s) => s.id === swapId);
  if (!match) return "small";
  const maxSaved = Math.max(...swaps.map((s) => s.savedMicrograms), 1);
  const ratio = match.savedMicrograms / maxSaved;
  if (ratio >= 0.65) return "large";
  if (ratio >= 0.3) return "medium";
  return "small";
}
