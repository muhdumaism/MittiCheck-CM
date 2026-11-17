/**
 * Crops offered as "planned crop". Nutrient doses are general recommended
 * doses (kg/ha of N, P2O5, K2O) used as the baseline for advice; verify with
 * the state agriculture department / partner lab for your region.
 * Display names come from messages/<lang>.json → crops.<key>.
 */
export const CROPS = {
  paddy: { n: 120, p: 60, k: 40 },
  wheat: { n: 120, p: 60, k: 40 },
  cotton: { n: 100, p: 50, k: 50 },
  sugarcane: { n: 250, p: 115, k: 115 },
  maize: { n: 120, p: 60, k: 40 },
  soybean: { n: 30, p: 60, k: 30 },
  groundnut: { n: 25, p: 50, k: 40 },
  tomato: { n: 120, p: 80, k: 60 },
  onion: { n: 100, p: 50, k: 80 },
} as const;

export type CropKey = keyof typeof CROPS;
export const CROP_KEYS = Object.keys(CROPS) as CropKey[];

export function isCropKey(v: string): v is CropKey {
  return v in CROPS;
}
