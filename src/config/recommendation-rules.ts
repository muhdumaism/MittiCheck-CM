import type { ParamKey, RatingKey } from "@/config/soil-ranges";
import type { CropKey } from "@/config/crops";

/**
 * Recommendation rules. Each rule fires when the parameter has one of the
 * listed ratings (and, optionally, the planned crop is in `crops`).
 * The text lives in messages/<lang>.json → recs.<key>, with {placeholders}
 * filled from `params`:
 *   - "crop": the planned crop (translated when rendered)
 *   - { dose: { nutrient, factor } }: crop baseline dose × factor, kg/ha
 *   - { product: { nutrient, factor, content } }: product kg per acre
 *     = baseline × factor / content / 2.471
 *
 * "now" = act for this crop; "next" = plan before next season.
 */

export type Nutrient = "n" | "p" | "k";

export type RuleParam =
  | { crop: true }
  | { dose: { nutrient: Nutrient; factor: number } }
  | { product: { nutrient: Nutrient; factor: number; content: number } };

export interface RecommendationRule {
  id: string;
  param: ParamKey;
  ratings: RatingKey[];
  crops?: CropKey[];
  group: "now" | "next";
  key: string;
  params?: Record<string, RuleParam>;
  /** Lower number = shown first. */
  priority: number;
}

const crop = { crop: true } as const;

export const RECOMMENDATION_RULES: RecommendationRule[] = [
  // Nitrogen
  {
    id: "n-low", param: "n", ratings: ["low"], group: "now", key: "n_low", priority: 10,
    params: { crop, dose: { dose: { nutrient: "n", factor: 1.25 } }, urea: { product: { nutrient: "n", factor: 1.25, content: 0.46 } } },
  },
  {
    id: "n-medium", param: "n", ratings: ["medium"], group: "now", key: "n_medium", priority: 12,
    params: { crop, dose: { dose: { nutrient: "n", factor: 1 } }, urea: { product: { nutrient: "n", factor: 1, content: 0.46 } } },
  },
  {
    id: "n-high", param: "n", ratings: ["high"], group: "now", key: "n_high", priority: 14,
    params: { crop, dose: { dose: { nutrient: "n", factor: 0.75 } }, urea: { product: { nutrient: "n", factor: 0.75, content: 0.46 } } },
  },
  // Phosphorus
  {
    id: "p-low", param: "p", ratings: ["low"], group: "now", key: "p_low", priority: 20,
    params: { crop, dose: { dose: { nutrient: "p", factor: 1.25 } }, ssp: { product: { nutrient: "p", factor: 1.25, content: 0.16 } } },
  },
  {
    id: "p-medium", param: "p", ratings: ["medium"], group: "now", key: "p_medium", priority: 22,
    params: { crop, dose: { dose: { nutrient: "p", factor: 1 } }, ssp: { product: { nutrient: "p", factor: 1, content: 0.16 } } },
  },
  {
    id: "p-high", param: "p", ratings: ["high"], group: "now", key: "p_high", priority: 24,
    params: { crop, dose: { dose: { nutrient: "p", factor: 0.75 } } },
  },
  // Potassium
  {
    id: "k-low", param: "k", ratings: ["low"], group: "now", key: "k_low", priority: 30,
    params: { crop, dose: { dose: { nutrient: "k", factor: 1.25 } }, mop: { product: { nutrient: "k", factor: 1.25, content: 0.6 } } },
  },
  {
    id: "k-medium", param: "k", ratings: ["medium"], group: "now", key: "k_medium", priority: 32,
    params: { crop, dose: { dose: { nutrient: "k", factor: 1 } }, mop: { product: { nutrient: "k", factor: 1, content: 0.6 } } },
  },
  { id: "k-high", param: "k", ratings: ["high"], group: "now", key: "k_high", priority: 34, params: { crop } },
  // Secondary & micronutrients
  { id: "s-def", param: "s", ratings: ["deficient"], group: "now", key: "s_deficient", priority: 40 },
  { id: "s-def-groundnut", param: "s", ratings: ["deficient"], crops: ["groundnut", "soybean"], group: "now", key: "s_deficient_oilseed", priority: 41, params: { crop } },
  { id: "zn-def", param: "zn", ratings: ["deficient"], group: "now", key: "zn_deficient", priority: 42 },
  { id: "zn-def-paddy", param: "zn", ratings: ["deficient"], crops: ["paddy", "maize", "wheat"], group: "now", key: "zn_deficient_cereal", priority: 43, params: { crop } },
  { id: "fe-def", param: "fe", ratings: ["deficient"], group: "now", key: "fe_deficient", priority: 44 },
  { id: "mn-def", param: "mn", ratings: ["deficient"], group: "now", key: "mn_deficient", priority: 45 },
  { id: "cu-def", param: "cu", ratings: ["deficient"], group: "now", key: "cu_deficient", priority: 46 },
  { id: "b-def", param: "b", ratings: ["deficient"], group: "now", key: "b_deficient", priority: 47 },
  { id: "b-def-sensitive", param: "b", ratings: ["deficient"], crops: ["cotton", "groundnut", "tomato", "onion"], group: "now", key: "b_deficient_sensitive", priority: 48, params: { crop } },
  // Salinity (act now)
  { id: "ec-caution", param: "ec", ratings: ["caution"], group: "now", key: "ec_caution", priority: 5 },
  { id: "ec-harmful", param: "ec", ratings: ["harmful"], group: "now", key: "ec_harmful", priority: 4 },
  // Organic carbon (next season)
  { id: "oc-low", param: "oc", ratings: ["low"], group: "next", key: "oc_low", priority: 50 },
  { id: "oc-low-cane", param: "oc", ratings: ["low"], crops: ["sugarcane"], group: "next", key: "oc_low_sugarcane", priority: 51 },
  { id: "oc-medium", param: "oc", ratings: ["medium"], group: "next", key: "oc_medium", priority: 52 },
  // pH (next season – amendments need time to act)
  { id: "ph-strong-acid", param: "ph", ratings: ["strongly_acidic"], group: "next", key: "ph_strongly_acidic", priority: 60 },
  { id: "ph-slight-acid", param: "ph", ratings: ["slightly_acidic"], group: "next", key: "ph_slightly_acidic", priority: 61 },
  { id: "ph-slight-alk", param: "ph", ratings: ["slightly_alkaline"], group: "next", key: "ph_slightly_alkaline", priority: 62 },
  { id: "ph-strong-alk", param: "ph", ratings: ["strongly_alkaline"], group: "next", key: "ph_strongly_alkaline", priority: 63 },
];

/** Always added at the end of "next season". */
export const RETEST_KEY = "retest";
