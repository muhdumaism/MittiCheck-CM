/**
 * Soil test rating ranges (Soil Health Card style, India).
 *
 * IMPORTANT: These ranges follow the commonly published Soil Health Card
 * guidelines and MUST be verified with the partner lab before use in the
 * field. Labs can edit them here (code defaults) or override them from
 * Admin → Rating ranges, which is stored in the `Setting` table under
 * the key "soilRanges" and takes precedence over these defaults.
 *
 * Band semantics: a value falls in the first band whose `max` it is below
 * (or equal to, when `inclusive` is true). The last band has no `max`.
 */

export const PARAMETER_KEYS = ["ph", "ec", "oc", "n", "p", "k", "s", "zn", "fe", "mn", "cu", "b"] as const;
export type ParamKey = (typeof PARAMETER_KEYS)[number];

export type RatingKey =
  | "low"
  | "medium"
  | "high"
  | "deficient"
  | "sufficient"
  | "strongly_acidic"
  | "slightly_acidic"
  | "neutral"
  | "slightly_alkaline"
  | "strongly_alkaline"
  | "normal"
  | "caution"
  | "harmful";

/** Visual tone: low = problem (red), medium = watch (amber), ok = good (green). */
export type Tone = "low" | "medium" | "ok";

export interface Band {
  rating: RatingKey;
  tone: Tone;
  max?: number;
  inclusive?: boolean;
}

export interface ParamRange {
  unit: string;
  decimals: number;
  /** Values outside this range trigger a "please double-check" warning on entry. */
  plausible: [number, number];
  /** Display span for the on-screen gauge. */
  gauge: [number, number];
  /** Text shown in the "normal range" column of the report. */
  normal: string;
  bands: Band[];
}

export type SoilRanges = Record<ParamKey, ParamRange>;

export const DEFAULT_SOIL_RANGES: SoilRanges = {
  ph: {
    unit: "",
    decimals: 1,
    plausible: [3, 11],
    gauge: [4, 10],
    normal: "6.5–7.5",
    bands: [
      { rating: "strongly_acidic", tone: "low", max: 5.5 },
      { rating: "slightly_acidic", tone: "medium", max: 6.5 },
      { rating: "neutral", tone: "ok", max: 7.5, inclusive: true },
      { rating: "slightly_alkaline", tone: "medium", max: 8.5, inclusive: true },
      { rating: "strongly_alkaline", tone: "low" },
    ],
  },
  ec: {
    unit: "dS/m",
    decimals: 2,
    plausible: [0, 16],
    gauge: [0, 3],
    normal: "< 1.0",
    bands: [
      { rating: "normal", tone: "ok", max: 1 },
      { rating: "caution", tone: "medium", max: 2, inclusive: true },
      { rating: "harmful", tone: "low" },
    ],
  },
  oc: {
    unit: "%",
    decimals: 2,
    plausible: [0, 5],
    gauge: [0, 1.2],
    normal: "0.50–0.75",
    bands: [
      { rating: "low", tone: "low", max: 0.5 },
      { rating: "medium", tone: "medium", max: 0.75, inclusive: true },
      { rating: "high", tone: "ok" },
    ],
  },
  n: {
    unit: "kg/ha",
    decimals: 0,
    plausible: [20, 1200],
    gauge: [0, 800],
    normal: "280–560",
    bands: [
      { rating: "low", tone: "low", max: 280 },
      { rating: "medium", tone: "medium", max: 560, inclusive: true },
      { rating: "high", tone: "ok" },
    ],
  },
  p: {
    unit: "kg/ha",
    decimals: 1,
    plausible: [0.5, 200],
    gauge: [0, 40],
    normal: "10–25",
    bands: [
      { rating: "low", tone: "low", max: 10 },
      { rating: "medium", tone: "medium", max: 25, inclusive: true },
      { rating: "high", tone: "ok" },
    ],
  },
  k: {
    unit: "kg/ha",
    decimals: 0,
    plausible: [20, 1500],
    gauge: [0, 450],
    normal: "110–280",
    bands: [
      { rating: "low", tone: "low", max: 110 },
      { rating: "medium", tone: "medium", max: 280, inclusive: true },
      { rating: "high", tone: "ok" },
    ],
  },
  s: {
    unit: "ppm",
    decimals: 1,
    plausible: [0.5, 200],
    gauge: [0, 30],
    normal: "≥ 10",
    bands: [
      { rating: "deficient", tone: "low", max: 10 },
      { rating: "sufficient", tone: "ok" },
    ],
  },
  zn: {
    unit: "ppm",
    decimals: 2,
    plausible: [0.05, 20],
    gauge: [0, 2],
    normal: "≥ 0.6",
    bands: [
      { rating: "deficient", tone: "low", max: 0.6 },
      { rating: "sufficient", tone: "ok" },
    ],
  },
  fe: {
    unit: "ppm",
    decimals: 2,
    plausible: [0.5, 200],
    gauge: [0, 15],
    normal: "≥ 4.5",
    bands: [
      { rating: "deficient", tone: "low", max: 4.5 },
      { rating: "sufficient", tone: "ok" },
    ],
  },
  mn: {
    unit: "ppm",
    decimals: 2,
    plausible: [0.2, 100],
    gauge: [0, 8],
    normal: "≥ 2.0",
    bands: [
      { rating: "deficient", tone: "low", max: 2 },
      { rating: "sufficient", tone: "ok" },
    ],
  },
  cu: {
    unit: "ppm",
    decimals: 2,
    plausible: [0.02, 20],
    gauge: [0, 1],
    normal: "≥ 0.2",
    bands: [
      { rating: "deficient", tone: "low", max: 0.2 },
      { rating: "sufficient", tone: "ok" },
    ],
  },
  b: {
    unit: "ppm",
    decimals: 2,
    plausible: [0.02, 10],
    gauge: [0, 1.5],
    normal: "≥ 0.5",
    bands: [
      { rating: "deficient", tone: "low", max: 0.5 },
      { rating: "sufficient", tone: "ok" },
    ],
  },
};
