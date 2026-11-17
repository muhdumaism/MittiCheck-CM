import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function flatten(obj: unknown, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") Object.assign(out, flatten(v, key));
    else out[key] = String(v);
  }
  return out;
}

const dir = path.join(process.cwd(), "messages");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
const catalogs = Object.fromEntries(files.map((f) => [f.replace(".json", ""), flatten(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")))]));
/** Top-level ICU arguments only: quoted literals and plural/select branch bodies are stripped first. */
const placeholders = (s: string) => {
  let x = s.replace(/'\{[^}]*\}'/g, "");
  for (let i = 0; i < 5; i++) x = x.replace(/(=\d+|zero|one|two|few|many|other)\s*\{[^{}]*\}/g, "");
  return [...new Set([...x.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]))].sort();
};

describe("message files", () => {
  it("includes English and Hindi", () => {
    expect(Object.keys(catalogs)).toEqual(expect.arrayContaining(["en", "hi"]));
  });

  for (const [locale, cat] of Object.entries(catalogs)) {
    if (locale === "en") continue;
    it(`${locale} has exactly the same keys as en`, () => {
      const missing = Object.keys(catalogs.en).filter((k) => !(k in cat));
      const extra = Object.keys(cat).filter((k) => !(k in catalogs.en));
      expect(missing, "missing keys").toEqual([]);
      expect(extra, "extra keys").toEqual([]);
    });

    it(`${locale} uses the same {placeholders} as en`, () => {
      const mismatched = Object.keys(catalogs.en).filter((k) => k in cat && placeholders(catalogs.en[k]).join() !== placeholders(cat[k]).join());
      expect(mismatched).toEqual([]);
    });
  }

  it("every language names itself", () => {
    for (const cat of Object.values(catalogs)) expect(cat["meta.languageName"]).toBeTruthy();
  });
});
