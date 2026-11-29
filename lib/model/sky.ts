import { SKY_LEVELS } from "@/lib/model/constants";

/** Maps a 24-hour PM2.5 series to the target shader smog level in `[0, 1]`. */
export function skyTargetForPm(pm24: readonly number[]): number {
  const avg = pm24.reduce((sum, val) => sum + val, 0) / (pm24.length || 1);
  for (const tier of SKY_LEVELS) {
    if (avg >= tier.minAvgPm) {
      return tier.smogLevel;
    }
  }
  return 0;
}
