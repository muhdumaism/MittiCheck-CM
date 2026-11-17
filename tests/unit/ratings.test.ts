import { describe, expect, it } from "vitest";
import { DEFAULT_SOIL_RANGES, gaugeGeometry, isPlausible, mergeRanges, rateAll, rateParameter, toneFor } from "@/lib/soil/ratings";

describe("rateParameter – Soil Health Card ranges", () => {
  it.each([
    ["oc", 0.49, "low"],
    ["oc", 0.5, "medium"],
    ["oc", 0.75, "medium"],
    ["oc", 0.76, "high"],
    ["n", 279, "low"],
    ["n", 280, "medium"],
    ["n", 560, "medium"],
    ["n", 561, "high"],
    ["p", 9.9, "low"],
    ["p", 10, "medium"],
    ["p", 25, "medium"],
    ["p", 25.1, "high"],
    ["k", 109, "low"],
    ["k", 110, "medium"],
    ["k", 280, "medium"],
    ["k", 281, "high"],
  ] as const)("%s = %s → %s", (key, value, expected) => {
    expect(rateParameter(key, value)).toBe(expected);
  });

  it.each([
    ["s", 9.99, "deficient"],
    ["s", 10, "sufficient"],
    ["zn", 0.59, "deficient"],
    ["zn", 0.6, "sufficient"],
    ["fe", 4.49, "deficient"],
    ["fe", 4.5, "sufficient"],
    ["mn", 1.99, "deficient"],
    ["mn", 2, "sufficient"],
    ["cu", 0.19, "deficient"],
    ["cu", 0.2, "sufficient"],
    ["b", 0.49, "deficient"],
    ["b", 0.5, "sufficient"],
  ] as const)("micronutrient %s = %s → %s", (key, value, expected) => {
    expect(rateParameter(key, value)).toBe(expected);
  });

  it.each([
    [5.4, "strongly_acidic"],
    [5.5, "slightly_acidic"],
    [6.4, "slightly_acidic"],
    [6.5, "neutral"],
    [7.5, "neutral"],
    [7.6, "slightly_alkaline"],
    [8.5, "slightly_alkaline"],
    [8.6, "strongly_alkaline"],
  ] as const)("pH %s → %s", (value, expected) => {
    expect(rateParameter("ph", value)).toBe(expected);
  });

  it.each([
    [0.99, "normal"],
    [1, "caution"],
    [2, "caution"],
    [2.01, "harmful"],
  ] as const)("EC %s → %s", (value, expected) => {
    expect(rateParameter("ec", value)).toBe(expected);
  });
});

describe("tones, plausibility and gauge", () => {
  it("maps ratings to traffic-light tones", () => {
    expect(toneFor("n", "low")).toBe("low");
    expect(toneFor("n", "medium")).toBe("medium");
    expect(toneFor("n", "high")).toBe("ok");
    expect(toneFor("ph", "neutral")).toBe("ok");
    expect(toneFor("ph", "strongly_alkaline")).toBe("low");
    expect(toneFor("zn", "deficient")).toBe("low");
  });

  it("flags implausible values (e.g. pH outside 3–11)", () => {
    expect(isPlausible("ph", 2.9)).toBe(false);
    expect(isPlausible("ph", 3)).toBe(true);
    expect(isPlausible("ph", 11.1)).toBe(false);
  });

  it("rates only numeric values", () => {
    expect(rateAll({ ph: 7, n: 200 })).toEqual({ ph: "neutral", n: "low" });
  });

  it("builds gauge segments that cover 0..1 and clamps the marker", () => {
    const g = gaugeGeometry("n", 5000);
    expect(g.segments[0].start).toBe(0);
    expect(g.segments.at(-1)!.end).toBe(1);
    expect(g.marker).toBe(1);
  });
});

describe("mergeRanges (admin overrides)", () => {
  it("applies valid overrides and ignores malformed ones", () => {
    const merged = mergeRanges({ n: { bands: [{ max: 250 }, { max: 500 }, {}] }, p: { bands: [{ max: "x" }] } });
    expect(merged.n.bands[0].max).toBe(250);
    expect(merged.n.bands[0].rating).toBe("low");
    expect(merged.p).toEqual(DEFAULT_SOIL_RANGES.p);
    expect(rateParameter("n", 260, merged)).toBe("medium");
  });
});
