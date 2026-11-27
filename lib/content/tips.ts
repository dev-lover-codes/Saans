import { z } from "zod";
import { SwapIdSchema, type SwapId, type SwapResult } from "@/lib/schemas/domain";

export const PlaybookGroupSchema = z.enum([
  "Indoor air",
  "Daily routine",
  "Sustainable swaps",
]);

export const PlaybookTipSchema = z
  .object({
    id: z.string().min(1),
    group: PlaybookGroupSchema,
    title: z.string().min(3).max(80),
    detail: z.string().min(10).max(260),
    relatedSwap: SwapIdSchema,
    freeFirst: z.boolean(),
    safetyNote: z.string().max(180).optional(),
  })
  .strict();

export type PlaybookTip = z.infer<typeof PlaybookTipSchema>;

const RAW_TIPS: PlaybookTip[] = [
  {
    id: "seal-gaps",
    group: "Indoor air",
    title: "Seal door gaps with a rolled towel",
    detail:
      "During peak hours, a damp or rolled towel under outer doors cuts smoky drafts for free.",
    relatedSwap: "closeAtPeak",
    freeFirst: true,
  },
  {
    id: "exhaust-cooking",
    group: "Indoor air",
    title: "Cook with the exhaust fan or cross-vent",
    detail:
      "Frying and tadka add indoor PM2.5 fast; run the chimney or open a kitchen vent while cooking, then shut it.",
    relatedSwap: "closeAtPeak",
    freeFirst: true,
  },
  {
    id: "damp-mop",
    group: "Indoor air",
    title: "Damp-mop instead of dry sweeping",
    detail:
      "Dry brooms kick settled fine dust back into breathing height. A wet cloth keeps floors clean without plumes.",
    relatedSwap: "purifier",
    freeFirst: true,
  },
  {
    id: "clean-room",
    group: "Indoor air",
    title: "Make one sleeping clean room",
    detail:
      "Keep one bedroom closed with a purifier or DIY box-fan MERV-13 filter so lungs recover overnight.",
    relatedSwap: "purifier",
    freeFirst: false,
    safetyNote:
      "⚠️ Safety: never leave a DIY fan unattended, and follow the filter and fan maker's instructions.",
  },
  {
    id: "shift-exercise",
    group: "Daily routine",
    title: "Move hard exercise indoors on severe days",
    detail:
      "Fast breathing pulls more PM2.5 deep into lungs; swap outdoor runs for indoor stretches when levels spike.",
    relatedSwap: "shiftWalk",
    freeFirst: true,
  },
  {
    id: "quiet-lanes",
    group: "Daily routine",
    title: "Walk lanes away from main roads",
    detail:
      "Side streets one block off traffic carry noticeably lower tailpipe dust than highway footpaths.",
    relatedSwap: "shiftWalk",
    freeFirst: true,
  },
  {
    id: "carpool-transit",
    group: "Sustainable swaps",
    title: "Bus, metro, or cycle for short trips",
    detail:
      "Sharing the school run or taking metro/cycle instead of a two-wheeler cuts tailpipe exhaust for the whole street.",
    relatedSwap: "mask",
    freeFirst: true,
  },
  {
    id: "no-burning-clean-fuel",
    group: "Sustainable swaps",
    title: "Use LPG or induction — never burn waste",
    detail:
      "Burning dry leaves or solid fuel spikes local winter smog. Switch to clean cooking fuel and report open burning.",
    relatedSwap: "closeAtPeak",
    freeFirst: true,
  },
];

export const PLAYBOOK_TIPS: readonly PlaybookTip[] = z
  .array(PlaybookTipSchema)
  .parse(RAW_TIPS);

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
