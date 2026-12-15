import Link from "next/link";
import { useTranslations } from "next-intl";
import { CircleHelp } from "lucide-react";
import { PARAMETER_KEYS, formatValue, rateParameter, toneFor, type ParamKey, type SoilRanges, type SoilRatings, type SoilValues } from "@/lib/soil/ratings";
import { RatingPill } from "./rating-pill";
import { Gauge } from "./gauge";

/** Results as rows: parameter, value + unit, rating pill (icon + text), and a gauge of where it falls. */
/** guideLinks: optional parameter → soil guide page, shown as a "What is this?" link on each name. */
export function ResultsTable({ values, params, ranges, ratings, guideLinks }: { values: SoilValues; params?: string[]; ranges: SoilRanges; ratings?: SoilRatings; guideLinks?: Partial<Record<ParamKey, string>> }) {
  const t = useTranslations();
  const keys = PARAMETER_KEYS.filter((k) => (params ? params.includes(k) : true) && typeof values[k] === "number");
  return (
    <div className="overflow-hidden rounded-[10px] border border-border bg-surface">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">{t("reports.results")}</caption>
        <thead className="hidden bg-sunken text-xs font-semibold uppercase tracking-wide text-ink-2 sm:table-header-group">
          <tr>
            <th scope="col" className="px-4 py-2.5">{t("reports.parameter")}</th>
            <th scope="col" className="px-4 py-2.5 text-right">{t("reports.value")}</th>
            <th scope="col" className="px-4 py-2.5">{t("reports.rating")}</th>
            <th scope="col" className="w-[28%] px-4 py-2.5">
              <span className="sr-only">{t("reports.normal")}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {keys.map((k: ParamKey) => {
            const v = values[k] as number;
            // Published reports keep the rating they were issued with, even if ranges are edited later.
            const rating = ratings?.[k] ?? rateParameter(k, v, ranges);
            const tone = toneFor(k, rating, ranges);
            const unit = ranges[k].unit;
            return (
              <tr key={k} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 px-4 py-3 sm:table-row sm:px-0 sm:py-0">
                <th scope="row" className="text-sm font-semibold text-ink sm:px-4 sm:py-3">
                  {guideLinks?.[k] ? (
                    <Link href={guideLinks[k]!} className="group inline-flex items-center gap-1 underline-offset-4 hover:underline" title={t("datasets.compare.learn")}>
                      {t(`params.${k}`)}
                      <CircleHelp className="size-3.5 text-ink-3 group-hover:text-primary-ink" aria-hidden />
                      <span className="sr-only">: {t("datasets.compare.learn")}</span>
                    </Link>
                  ) : (
                    t(`params.${k}`)
                  )}
                  <span className="block text-xs font-normal text-ink-2">
                    {t("reports.normal")}: {ranges[k].normal} {unit}
                  </span>
                </th>
                <td className="tnum text-right text-base font-bold text-ink sm:px-4 sm:py-3">
                  {formatValue(k, v, ranges)}
                  {unit && <span className="ml-1 text-xs font-medium text-ink-2">{unit}</span>}
                </td>
                <td className="sm:px-4 sm:py-3">
                  <RatingPill rating={rating} tone={tone} />
                </td>
                <td className="self-center sm:px-4 sm:py-3">
                  <Gauge param={k} value={v} ranges={ranges} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
