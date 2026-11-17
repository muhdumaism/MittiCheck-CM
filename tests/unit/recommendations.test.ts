import { describe, expect, it } from "vitest";
import { buildRecommendations } from "@/lib/soil/recommendations";
import { RECOMMENDATION_RULES } from "@/config/recommendation-rules";
import en from "../../messages/en.json";
import hi from "../../messages/hi.json";

describe("buildRecommendations", () => {
  it("advises more urea split into doses when N is low (crop-specific dose)", () => {
    const recs = buildRecommendations({ n: "low" }, "wheat");
    const n = recs.now.find((r) => r.key === "n_low")!;
    expect(n).toBeDefined();
    expect(n.params.crop).toBe("wheat");
    expect(n.params.dose).toBe(150); // 120 kg/ha × 1.25
    expect(n.params.urea).toBe(Math.round(150 / 0.46 / 2.471));
  });

  it("puts organic carbon and pH amendments under next season", () => {
    const recs = buildRecommendations({ oc: "low", ph: "strongly_acidic" }, "paddy");
    expect(recs.next.map((r) => r.key)).toEqual(expect.arrayContaining(["oc_low", "ph_strongly_acidic"]));
    expect(recs.now.find((r) => r.key === "oc_low")).toBeUndefined();
  });

  it("adds crop-specific rules only for matching crops", () => {
    expect(buildRecommendations({ zn: "deficient" }, "paddy").now.map((r) => r.key)).toContain("zn_deficient_cereal");
    expect(buildRecommendations({ zn: "deficient" }, "tomato").now.map((r) => r.key)).not.toContain("zn_deficient_cereal");
  });

  it("orders salinity first and always ends with a retest reminder", () => {
    const recs = buildRecommendations({ ec: "harmful", n: "low" }, "cotton");
    expect(recs.now[0].key).toBe("ec_harmful");
    expect(recs.next.at(-1)!.key).toBe("retest");
  });

  it("says 'maintain' when nothing needs fixing next season", () => {
    expect(buildRecommendations({ oc: "high", ph: "neutral" }, "maize").next.map((r) => r.key)).toEqual(["maintain", "retest"]);
  });

  it("has English and Hindi text for every rule", () => {
    const keys = new Set([...RECOMMENDATION_RULES.map((r) => r.key), "maintain", "retest"]);
    for (const k of keys) {
      expect((en.recs as Record<string, string>)[k], `en recs.${k}`).toBeTruthy();
      expect((hi.recs as Record<string, string>)[k], `hi recs.${k}`).toBeTruthy();
    }
  });
});
