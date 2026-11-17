import {
  DEFAULT_SOIL_RANGES,
  PARAMETER_KEYS,
  type Band,
  type ParamKey,
  type ParamRange,
  type RatingKey,
  type SoilRanges,
  type Tone,
} from "@/config/soil-ranges";

export { PARAMETER_KEYS, DEFAULT_SOIL_RANGES };
export type { ParamKey, RatingKey, SoilRanges, Tone };

export type SoilValues = Partial<Record<ParamKey, number>>;
export type SoilRatings = Partial<Record<ParamKey, RatingKey>>;

export function findBand(value: number, range: ParamRange): Band {
  for (const band of range.bands) {
    if (band.max === undefined) return band;
    if (value < band.max || (band.inclusive && value === band.max)) return band;
  }
  return range.bands[range.bands.length - 1];
}

export function rateParameter(key: ParamKey, value: number, ranges: SoilRanges = DEFAULT_SOIL_RANGES): RatingKey {
  return findBand(value, ranges[key]).rating;
}

export function toneFor(key: ParamKey, rating: RatingKey, ranges: SoilRanges = DEFAULT_SOIL_RANGES): Tone {
  return ranges[key].bands.find((b) => b.rating === rating)?.tone ?? "medium";
}

export function rateAll(values: SoilValues, ranges: SoilRanges = DEFAULT_SOIL_RANGES): SoilRatings {
  const out: SoilRatings = {};
  for (const key of PARAMETER_KEYS) {
    const v = values[key];
    if (typeof v === "number" && Number.isFinite(v)) out[key] = rateParameter(key, v, ranges);
  }
  return out;
}

export function isPlausible(key: ParamKey, value: number, ranges: SoilRanges = DEFAULT_SOIL_RANGES): boolean {
  const [min, max] = ranges[key].plausible;
  return value >= min && value <= max;
}

/** Gauge geometry: band segments and the marker position, all as 0..1 fractions. */
export function gaugeGeometry(key: ParamKey, value: number, ranges: SoilRanges = DEFAULT_SOIL_RANGES) {
  const range = ranges[key];
  const [lo, hi] = range.gauge;
  const span = hi - lo || 1;
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  let start = 0;
  const segments = range.bands.map((band) => {
    const end = band.max === undefined ? 1 : clamp((band.max - lo) / span);
    const seg = { tone: band.tone, rating: band.rating, start, end };
    start = end;
    return seg;
  });
  return { segments, marker: clamp((value - lo) / span) };
}

export function formatValue(key: ParamKey, value: number, ranges: SoilRanges = DEFAULT_SOIL_RANGES): string {
  return value.toFixed(ranges[key].decimals);
}

/** Merge a stored override (possibly partial / older shape) with defaults, dropping anything malformed. */
export function mergeRanges(override: unknown): SoilRanges {
  const merged: SoilRanges = structuredClone(DEFAULT_SOIL_RANGES);
  if (!override || typeof override !== "object") return merged;
  for (const key of PARAMETER_KEYS) {
    const o = (override as Record<string, unknown>)[key] as Partial<ParamRange> | undefined;
    if (!o || !Array.isArray(o.bands)) continue;
    const def = merged[key];
    const bandsOk =
      o.bands.length === def.bands.length &&
      o.bands.every((b, i) => i === o.bands!.length - 1 || (typeof b.max === "number" && Number.isFinite(b.max)));
    if (!bandsOk) continue;
    merged[key] = {
      ...def,
      normal: typeof o.normal === "string" ? o.normal : def.normal,
      bands: def.bands.map((b, i) => ({ ...b, max: i === def.bands.length - 1 ? undefined : o.bands![i].max })),
    };
  }
  return merged;
}
