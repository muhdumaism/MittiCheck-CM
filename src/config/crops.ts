/**
 * Crops offered as "planned crop". Nutrient doses are general recommended
 * doses (kg/ha of N, P2O5, K2O) used as the baseline for advice; verify with
 * the state agriculture department / partner lab for your region.
 * Doses for ragi, potato, tea, coffee, cardamom and the pulses come from the
 * SOIL CARE crop–soil reference (Dataset E: TNAU / ICAR institutes), using the
 * general irrigated recommendation. Coconut, banana and black pepper are dosed
 * per palm / plant / vine, so they carry no per-hectare dose and advice points
 * to the crop guide instead of printing a per-acre amount.
 * Display names come from messages/<lang>.json → crops.<key>.
 */
export interface HectareDose {
  n: number;
  p: number;
  k: number;
}
export interface PerPlantDose {
  perPlant: "palm" | "plant" | "vine";
}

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
  ragi: { n: 60, p: 30, k: 30 },
  potato: { n: 150, p: 80, k: 100 },
  chickpea: { n: 25, p: 50, k: 25 },
  pigeonpea: { n: 25, p: 50, k: 25 },
  greengram: { n: 25, p: 50, k: 25 },
  blackgram: { n: 25, p: 50, k: 25 },
  tea: { n: 100, p: 30, k: 100 },
  coffee: { n: 140, p: 90, k: 120 },
  cardamom: { n: 75, p: 75, k: 150 },
  coconut: { perPlant: "palm" },
  banana: { perPlant: "plant" },
  blackpepper: { perPlant: "vine" },
} as const satisfies Record<string, HectareDose | PerPlantDose>;

export type CropKey = keyof typeof CROPS;
export const CROP_KEYS = Object.keys(CROPS) as CropKey[];

export function isCropKey(v: string): v is CropKey {
  return v in CROPS;
}

/** The per-hectare dose, or null for crops dosed per palm / plant / vine. */
export function hectareDose(crop: CropKey): HectareDose | null {
  const c: HectareDose | PerPlantDose = CROPS[crop];
  return "n" in c ? c : null;
}
