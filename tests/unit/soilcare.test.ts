import { describe, expect, it } from "vitest";
import { benchmark, bandDistribution, comparableValues, COMPARABLE_COUNT, CROP_REFS, cropRefForKey, filterLabs, flagKey, LABS, LAB_STATES, PARAMETERS, SAMPLES } from "@/lib/soilcare";
import { buildRecommendations } from "@/lib/soil/recommendations";
import { CROP_KEYS, hectareDose } from "@/config/crops";
import en from "../../messages/en.json";

describe("SOIL CARE reference data", () => {
  it("has every lab, all 36 states/UTs, and no invented 'Not Available' strings", () => {
    expect(LABS).toHaveLength(248);
    expect(LAB_STATES).toHaveLength(36);
    for (const l of LABS) for (const v of Object.values(l)) if (typeof v === "string") expect(v).not.toMatch(/^not available$/i);
    expect(LABS.filter((l) => l.nabl)).toHaveLength(32);
    expect(LABS.every((l) => l.lat === null && l.lng === null)).toBe(true); // coordinates are not published, so none are shown
  });

  it("filters labs by state, ownership, NABL and text", () => {
    expect(filterLabs({ state: "Haryana" })).toHaveLength(14);
    expect(filterLabs({ nabl: true }).every((l) => l.nabl)).toBe(true);
    expect(filterLabs({ ownership: "Private" })).toHaveLength(23);
    expect(filterLabs({ q: "port blair" }).length).toBeGreaterThan(0);
  });

  it("keeps 27 parameters and 21 crops, mapped to the app's keys", () => {
    expect(PARAMETERS).toHaveLength(27);
    expect(new Set(PARAMETERS.map((p) => p.appKey).filter(Boolean))).toEqual(new Set(["ph", "ec", "oc", "n", "p", "k", "s", "zn", "fe", "mn", "cu", "b"]));
    expect(CROP_REFS).toHaveLength(21);
    expect(cropRefForKey("paddy")).toMatchObject({ phMin: 5.5, phMax: 6.5, ecMax: 3 });
  });

  it("never compares total-nutrient or anomalous-unit values", () => {
    expect(SAMPLES).toHaveLength(100);
    expect(SAMPLES.reduce((n, s) => n + s.measurements.length, 0)).toBe(988);
    for (const s of SAMPLES)
      for (const m of s.measurements) {
        if (["total", "anomaly"].includes(flagKey(m.flag))) expect(m.std).toBeNull();
        if (!m.key) expect(m.std).toBeNull();
      }
    expect(COMPARABLE_COUNT).toBe(629);
  });

  it("converts units only by the documented rules", () => {
    const oc = comparableValues("oc");
    expect(Math.max(...oc)).toBeLessThan(10); // g/kg values were divided by 10
    const ec = comparableValues("ec");
    expect(Math.max(...ec)).toBeLessThan(20); // µS/cm values were divided by 1000
    const gkg = SAMPLES.flatMap((s) => s.measurements).find((m) => flagKey(m.flag) === "gkg")!;
    expect(gkg.std!.value).toBeCloseTo(gkg.value / 10, 3);
  });

  it("rates comparable samples into Soil Health Card bands and benchmarks a value", () => {
    const d = bandDistribution("n");
    expect(d.total).toBe(78);
    expect(d.bands.reduce((n, b) => n + b.count, 0)).toBe(78);
    const b = benchmark("n", 280, "Tamil Nadu")!;
    expect(b.state).toBe("Tamil Nadu");
    expect(b.percentile).toBeGreaterThanOrEqual(0);
    expect(b.percentile).toBeLessThanOrEqual(100);
    expect(benchmark("n", 280, "Delhi")!.state).toBeNull(); // too few samples → falls back to all of India
  });
});

describe("crops from Dataset E", () => {
  it("every crop has a display name", () => {
    for (const k of CROP_KEYS) expect((en.crops as Record<string, string>)[k], k).toBeTruthy();
  });

  it("per-plant crops never get a per-acre dose", () => {
    expect(hectareDose("coconut")).toBeNull();
    const recs = buildRecommendations({ n: "low", p: "low", k: "low", zn: "deficient" }, "coconut");
    const keys = recs.now.map((r) => r.key);
    expect(keys).not.toContain("n_low");
    expect(keys).toContain("perplant_dose");
    expect(keys).toContain("zn_deficient"); // non-dose advice still applies
  });

  it("per-hectare crops use their Dataset E dose", () => {
    const n = buildRecommendations({ n: "low" }, "ragi").now.find((r) => r.key === "n_low")!;
    expect(n.params.dose).toBe(75); // 60 kg N/ha × 1.25
  });
});
