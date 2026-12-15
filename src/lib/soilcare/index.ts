import "server-only";
import labsJson from "@/data/soilcare/labs.json";
import parametersJson from "@/data/soilcare/parameters.json";
import samplesJson from "@/data/soilcare/samples.json";
import cropsJson from "@/data/soilcare/crops.json";
import metaJson from "@/data/soilcare/meta.json";
import { DEFAULT_SOIL_RANGES, type ParamKey } from "@/config/soil-ranges";
import { rateParameter, toneFor } from "@/lib/soil/ratings";

/**
 * SOIL CARE reference datasets (real-world India data, retrieved 2026-12-15), converted by
 * scripts/import-soilcare.mjs. Read-only and bundled with the app.
 */

export interface DirectoryLab {
  id: string;
  name: string;
  category: string;
  ownership: string;
  state: string;
  district: string | null;
  city: string | null;
  address: string | null;
  pin: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  nabl: boolean;
  accreditationNo: string | null;
  operatingStatus: string | null;
  facilities: string | null;
  parameters: string | null;
  collection: string | null;
  submission: string | null;
  delivery: string | null;
  verification: string;
  sourceUrl: string | null;
  retrieved: string;
}

export interface ReferenceParameter {
  id: string;
  slug: string;
  name: string;
  category: string;
  abbreviation: string;
  appKey: ParamKey | null;
  description: string;
  unit: string;
  basis: string | null;
  method: string;
  equipment: string | null;
  ranges: string;
  classification: string;
  significance: string;
  deficiency: string | null;
  excess: string | null;
  corrective: string | null;
  crops: string | null;
  reference: string | null;
  sourceUrl: string | null;
}

export interface Measurement {
  param: string;
  key: ParamKey | null;
  value: number;
  unit: string;
  method: string | null;
  flag: string;
  /** Value in the app's rating unit, only when a documented conversion applies; null = not comparable. */
  std: { value: number; unit: string; note: string | null } | null;
}

export interface SoilSample {
  id: string;
  originalId: string | null;
  institution: string | null;
  state: string;
  district: string | null;
  location: string | null;
  lat: number | null;
  lng: number | null;
  collected: string | null;
  depth: string | null;
  crop: string | null;
  soilType: string | null;
  source: string;
  sourceUrl: string | null;
  license: string | null;
  measurements: Measurement[];
}

export interface CropReference {
  id: string;
  slug: string;
  name: string;
  scientificName: string | null;
  category: string;
  appKey: string | null;
  soils: string | null;
  phRange: string;
  phMin: number | null;
  phMax: number | null;
  ecLimit: string;
  ecMax: number | null;
  npk: string | null;
  micronutrients: string | null;
  symptoms: string | null;
  irrigation: string | null;
  notes: string | null;
  amendments: string | null;
  fertiliser: string | null;
  states: string | null;
  reference: string | null;
  sourceUrl: string | null;
}

export const LABS = labsJson as DirectoryLab[];
export const PARAMETERS = parametersJson as ReferenceParameter[];
export const SAMPLES = samplesJson as SoilSample[];
export const CROP_REFS = cropsJson as CropReference[];
export const META = metaJson as {
  name: string;
  retrieved: string;
  counts: Record<string, number>;
  flagCounts: Record<string, number>;
  repositories: { name: string; license: string; url: string }[];
  files: { file: string; dataset: string; label: string; bytes: number }[];
};

// ---------- Labs ----------
export interface LabFilter {
  q?: string;
  state?: string;
  ownership?: string;
  nabl?: boolean;
}

export function filterLabs(f: LabFilter): DirectoryLab[] {
  const q = f.q?.trim().toLowerCase();
  return LABS.filter(
    (l) =>
      (!f.state || l.state === f.state) &&
      (!f.ownership || l.ownership === f.ownership) &&
      (!f.nabl || l.nabl) &&
      (!q || [l.name, l.district, l.city, l.address, l.pin].some((v) => v?.toLowerCase().includes(q))),
  );
}

export const getDirectoryLab = (id: string) => LABS.find((l) => l.id === id) ?? null;

export function countBy<T>(xs: T[], key: (x: T) => string) {
  const m = new Map<string, number>();
  for (const x of xs) m.set(key(x), (m.get(key(x)) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export const LAB_STATES = [...new Set(LABS.map((l) => l.state))].sort();
export const LAB_OWNERSHIPS = ["Government", "Research Institution", "University", "Private"] as const;
/** Message key (datasets.labs.ownerships.*) for each ownership value in the data. */
export const OWNERSHIP_KEY: Record<string, string> = { Government: "government", "Research Institution": "research", University: "university", Private: "private" };

// ---------- Parameters & crops ----------
export const getParameter = (slug: string) => PARAMETERS.find((p) => p.slug === slug) ?? null;
export const parameterForKey = (key: string) => PARAMETERS.find((p) => p.appKey === key) ?? null;
export const PARAMETER_CATEGORIES = [...new Set(PARAMETERS.map((p) => p.category))];
export const getCropRef = (slug: string) => CROP_REFS.find((c) => c.slug === slug) ?? null;
export const cropRefForKey = (key: string) => CROP_REFS.find((c) => c.appKey === key) ?? null;

// ---------- Real samples ----------
/** Message key (datasets.data.flagNames.*) for a quality flag. */
export function flagKey(flag: string) {
  if (flag === "PASS") return "pass";
  if (flag.includes("g_kg")) return "gkg";
  if (flag.includes("OXIDE")) return "oxide";
  if (flag.includes("uS_cm")) return "uscm";
  if (flag.includes("TOTAL")) return "total";
  if (flag.includes("ALKALINE")) return "alkaline";
  return "anomaly";
}

/** Source studies with how many samples each contributed. */
export const SAMPLE_SOURCES = (() => {
  const m = new Map<string, { source: string; url: string | null; license: string | null; states: Set<string>; count: number }>();
  for (const s of SAMPLES) {
    const e = m.get(s.source) ?? { source: s.source, url: s.sourceUrl, license: s.license, states: new Set<string>(), count: 0 };
    e.count++;
    e.states.add(s.state);
    m.set(s.source, e);
  }
  return [...m.values()].sort((a, b) => b.count - a.count).map((e) => ({ ...e, states: [...e.states] }));
})();

export const COMPARABLE_COUNT = SAMPLES.reduce((n, s) => n + s.measurements.filter((m) => m.std).length, 0);

/** Standardised value of one parameter in a sample, if comparable. */
export const sampleValue = (s: SoilSample, key: ParamKey) => s.measurements.find((m) => m.key === key && m.std)?.std?.value ?? null;
export const getSample = (id: string) => SAMPLES.find((s) => s.id === id) ?? null;
export const SAMPLE_STATES = countBy(SAMPLES, (s) => s.state);

/** Comparable values (documented unit conversions applied) for one parameter, optionally for one state. */
export function comparableValues(key: ParamKey, state?: string): number[] {
  const out: number[] = [];
  for (const s of SAMPLES) {
    if (state && s.state !== state) continue;
    for (const m of s.measurements) if (m.key === key && m.std) out.push(m.std.value);
  }
  return out.sort((a, b) => a - b);
}

export function quantile(sorted: number[], q: number) {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** How many comparable real samples fall in each Soil Health Card rating band (default national ranges). */
export function bandDistribution(key: ParamKey) {
  const values = comparableValues(key);
  const ranges = DEFAULT_SOIL_RANGES;
  const bands = ranges[key].bands.map((b) => ({ rating: b.rating, tone: b.tone, count: 0 }));
  for (const v of values) {
    const rating = rateParameter(key, v, ranges);
    const band = bands.find((b) => b.rating === rating);
    if (band) band.count++;
  }
  return { total: values.length, bands, median: quantile(values, 0.5) };
}

/** Where a farmer's value sits among comparable real Indian samples (whole dataset, or their state when it has ≥ 5). */
export function benchmark(key: ParamKey, value: number, state?: string | null) {
  const inState = state ? comparableValues(key, state) : [];
  const scope = inState.length >= 5 ? { values: inState, state } : { values: comparableValues(key), state: null };
  const n = scope.values.length;
  if (n < 5) return null;
  const below = scope.values.filter((v) => v < value).length;
  return { n, state: scope.state, median: quantile(scope.values, 0.5)!, percentile: Math.round((below / n) * 100) };
}

export { toneFor };
