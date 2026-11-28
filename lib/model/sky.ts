import { SKY_LEVELS } from "@/lib/model/constants";

/** Maps a 24-hour PM2.5 series to the target shader fog intensity `k` in `[0, 1]`. */
export function skyTargetForPm(pm24: readonly number[]): number {
  const avg = pm24.reduce((sum, v) => sum + v, 0) / (pm24.length || 1);
  for (const tier of SKY_LEVELS) {
    if (avg >= tier.minAvgPm) {
      return tier.k;
    }
  }
  return 0;
}
