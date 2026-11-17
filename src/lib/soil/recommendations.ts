import { CROPS, isCropKey, type CropKey } from "@/config/crops";
import { RECOMMENDATION_RULES, RETEST_KEY, type RecommendationRule } from "@/config/recommendation-rules";
import type { SoilRatings } from "./ratings";

export interface Recommendation {
  id: string;
  key: string;
  params: Record<string, string | number>;
}

export interface RecommendationSet {
  now: Recommendation[];
  next: Recommendation[];
}

const HA_PER_ACRE = 2.471;

function resolveParams(rule: RecommendationRule, crop: CropKey): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [name, p] of Object.entries(rule.params ?? {})) {
    if ("crop" in p) out[name] = crop;
    else if ("dose" in p) out[name] = Math.round(CROPS[crop][p.dose.nutrient] * p.dose.factor);
    else {
      const kgPerAcre = (CROPS[crop][p.product.nutrient] * p.product.factor) / p.product.content / HA_PER_ACRE;
      out[name] = Math.round(kgPerAcre);
    }
  }
  return out;
}

/** Pure: ratings + planned crop → grouped recommendations (as message keys + params). */
export function buildRecommendations(
  ratings: SoilRatings,
  plannedCrop: string,
  rules: RecommendationRule[] = RECOMMENDATION_RULES,
): RecommendationSet {
  const crop: CropKey = isCropKey(plannedCrop) ? plannedCrop : "paddy";
  const fired = rules
    .filter((r) => {
      const rating = ratings[r.param];
      return rating !== undefined && r.ratings.includes(rating) && (!r.crops || r.crops.includes(crop));
    })
    .sort((a, b) => a.priority - b.priority);

  const toRec = (r: RecommendationRule): Recommendation => ({ id: r.id, key: r.key, params: resolveParams(r, crop) });
  const now = fired.filter((r) => r.group === "now").map(toRec);
  const next = fired.filter((r) => r.group === "next").map(toRec);
  if (next.length === 0) next.push({ id: "maintain", key: "maintain", params: {} });
  next.push({ id: "retest", key: RETEST_KEY, params: {} });
  return { now, next };
}
