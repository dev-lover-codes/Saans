/**
 * Dose model constants for Saans.
 *
 * Every physical assumption for the Breath Budget lives in this single file
 * so it can be audited, tested, and surfaced directly in the site footer.
 */

/** Resting breathing rate in cubic metres per hour (⚠️ UNVERIFIED — check against a trusted source before the final submit). */
export const RATE_REST = 0.5;

/** Light walking / commuting breathing rate in cubic metres per hour (⚠️ UNVERIFIED — check against a trusted source before the final submit). */
export const RATE_WALK = 1.0;

/** Fraction of outdoor PM2.5 penetrating indoors with windows open (⚠️ UNVERIFIED — check against a trusted source before the final submit). */
export const RATIO_OPEN = 0.9;

/** Fraction of outdoor PM2.5 penetrating indoors with windows closed (⚠️ UNVERIFIED — check against a trusted source before the final submit). */
export const RATIO_CLOSED = 0.6;

/** Fraction of outdoor PM2.5 indoors when running an air purifier (⚠️ UNVERIFIED — check against a trusted source before the final submit). */
export const RATIO_PURIFIER = 0.3;

/** Fraction of outdoor PM2.5 passing through a well-fitted N95-type mask (⚠️ UNVERIFIED — check against a trusted source before the final submit). */
export const MASK_LEAK = 0.2;

/** Uncertainty band (±25%) applied to every estimated saving (⚠️ UNVERIFIED — check against a trusted source before the final submit). */
export const RANGE = 0.25;

/** Severity band identifier used for bar chart colors and labels. */
export type BandId = "good" | "fair" | "poor" | "severe";

/** Display metadata and upper PM2.5 threshold for a severity band. */
export interface AirBand {
  readonly id: BandId;
  readonly label: string;
  readonly color: string;
  readonly maxInclusive: number;
}

/** PM2.5 display bands in µg/m³ (⚠️ UNVERIFIED — check against a trusted source before the final submit). */
export const BANDS = [
  { id: "good", label: "Good ≤ 30", color: "#8fc3a0", maxInclusive: 30 },
  { id: "fair", label: "Fair 31–60", color: "#e0c35a", maxInclusive: 60 },
  { id: "poor", label: "Poor 61–120", color: "#e08a3c", maxInclusive: 120 },
  {
    id: "severe",
    label: "Severe > 120",
    color: "#b8402a",
    maxInclusive: Number.POSITIVE_INFINITY,
  },
] as const satisfies readonly AirBand[];

/** Labelled fallback 24-hour PM2.5 sample profile (µg/m³) shown before a live city is loaded. */
export const SAMPLE_PM24: readonly number[] = [
  118, 126, 140, 152, 160, 158, 150, 138, 120, 104, 92, 84, 80, 78, 86, 104,
  128, 150, 172, 188, 180, 160, 142, 128,
];

/** Mapping tier from 24h mean PM2.5 to shader smog opacity (`smogLevel`). */
export interface SkyLevel {
  readonly minAvgPm: number;
  readonly smogLevel: number;
}

/** Descending 24h mean PM2.5 thresholds mapping air quality to shader sky opacity (⚠️ UNVERIFIED — visual scale only). */
export const SKY_LEVELS = [
  { minAvgPm: 90, smogLevel: 1 },
  { minAvgPm: 45, smogLevel: 0.6 },
  { minAvgPm: 25, smogLevel: 0.3 },
  { minAvgPm: 0, smogLevel: 0 },
] as const satisfies readonly SkyLevel[];

/** Plain-English summary of constants rendered in the footer. */
export const ASSUMPTION_NOTES: readonly string[] = [
  `Breathing: rest ${RATE_REST}, walking ${RATE_WALK} m³/h ⚠️ UNVERIFIED`,
  `Indoor share of outdoor PM2.5: open ${RATIO_OPEN}, closed ${RATIO_CLOSED}, purifier ${RATIO_PURIFIER} ⚠️ UNVERIFIED`,
  `Fitted N95 mask lets in about ${Math.round(MASK_LEAK * 100)}% ⚠️ UNVERIFIED`,
  `All savings carry a ±${Math.round(RANGE * 100)}% range`,
];
