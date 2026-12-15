import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BarChart3, ChevronRight, Sprout } from "lucide-react";
import type { ParamKey, SoilRanges, SoilValues } from "@/lib/soil/ratings";
import { benchmark, cropRefForKey } from "@/lib/soilcare";
import { TonePill } from "@/components/soil/rating-pill";

/**
 * Two cards on the farmer report built from the SOIL CARE reference data:
 * - Crop fit: soil pH and EC against the planned crop's preferred range (Dataset E).
 * - Benchmark: where each main result sits among comparable real Indian lab results (Dataset C).
 */
export async function ReportInsights({ values, crop, state, ranges }: { values: SoilValues; crop: string; state: string | null; ranges: SoilRanges }) {
  const t = await getTranslations();
  const ref = cropRefForKey(crop);
  const cropName = t(`crops.${crop}`);
  const ph = values.ph;
  const ec = values.ec;

  const phVerdict = ref && ph !== undefined && ref.phMin !== null && ref.phMax !== null ? (ph < ref.phMin ? "acidic" : ph > ref.phMax ? "alkaline" : "ok") : null;
  const ecVerdict = ref && ec !== undefined && ref.ecMax !== null ? (ec > ref.ecMax ? "salty" : "ok") : null;

  const keys: ParamKey[] = ["ph", "oc", "n", "p", "k"];
  const benches = keys
    .filter((k) => typeof values[k] === "number")
    .map((k) => ({ key: k, value: values[k]!, b: benchmark(k, values[k]!, state) }))
    .filter((x) => x.b);
  const scope = benches.find((x) => x.b?.state)?.b?.state ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section aria-labelledby="crop-fit" className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4 sm:p-5">
        <h2 id="crop-fit" className="flex items-center gap-2 text-base font-bold text-ink">
          <Sprout className="size-5 text-primary-ink" aria-hidden /> {t("datasets.cropFit.title", { crop: cropName })}
        </h2>
        {!ref || (!phVerdict && !ecVerdict) ? (
          <p className="text-sm text-ink-2">{t("datasets.cropFit.none")}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {phVerdict && (
              <li className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span>
                  <span className="tnum block font-semibold text-ink">{t("datasets.cropFit.ph", { value: ph! })}</span>
                  <span className="tnum block text-sm text-ink-2">{t("datasets.cropFit.phPrefers", { crop: cropName, min: ref.phMin!, max: ref.phMax! })}</span>
                </span>
                <TonePill tone={phVerdict === "ok" ? "ok" : "medium"}>{phVerdict === "ok" ? t("datasets.cropFit.ok", { crop: cropName }) : t(`datasets.cropFit.${phVerdict}`)}</TonePill>
              </li>
            )}
            {ecVerdict && (
              <li className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span>
                  <span className="tnum block font-semibold text-ink">{t("datasets.cropFit.ec", { value: ec! })}</span>
                  <span className="tnum block text-sm text-ink-2">{t("datasets.cropFit.ecLimit", { crop: cropName, max: ref.ecMax! })}</span>
                </span>
                <TonePill tone={ecVerdict === "ok" ? "ok" : "low"}>{ecVerdict === "ok" ? t("datasets.cropFit.ok", { crop: cropName }) : t("datasets.cropFit.salty")}</TonePill>
              </li>
            )}
          </ul>
        )}
        {ref && (
          <Link href={`/guide/crops/${ref.slug}`} className="mt-auto inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">
            {t("datasets.cropFit.guide", { crop: cropName })} <ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </section>

      {benches.length > 0 && (
        <section aria-labelledby="benchmark" className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4 sm:p-5">
          <div>
            <h2 id="benchmark" className="flex items-center gap-2 text-base font-bold text-ink">
              <BarChart3 className="size-5 text-primary-ink" aria-hidden /> {t("datasets.compare.title")}
            </h2>
            <p className="text-sm text-ink-2">{t("datasets.compare.lead", { scope: scope ?? t("datasets.compare.scopeIndia") })}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {benches.map(({ key, b }) => (
              <li key={key}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                  <span className="font-semibold text-ink">{t(`params.${key}`)}</span>
                  <span className="tnum text-xs text-ink-2">{t("datasets.compare.median", { value: `${Number(b!.median.toFixed(2))} ${ranges[key].unit}`.trim() })}</span>
                </div>
                <div className="relative mt-1.5 h-2 rounded-full bg-sunken" aria-hidden>
                  <span className="absolute inset-y-0 left-0 rounded-full bg-primary/30" style={{ width: `${b!.percentile}%` }} />
                  <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-primary" style={{ left: `${Math.min(98, Math.max(2, b!.percentile))}%` }} />
                </div>
                <p className="tnum mt-1 text-xs text-ink-2">{t("datasets.compare.higherThan", { pct: b!.percentile, n: b!.n })}</p>
              </li>
            ))}
          </ul>
          <Link href="/data" className="mt-auto inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">
            {t("datasets.compare.seeData")} <ChevronRight className="size-4" aria-hidden />
          </Link>
        </section>
      )}
    </div>
  );
}
