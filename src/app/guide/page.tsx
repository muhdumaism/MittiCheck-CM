import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ChevronRight, FileCheck2, Sprout } from "lucide-react";
import { CROP_REFS, META, PARAMETER_CATEGORIES, PARAMETERS } from "@/lib/soilcare";
import { DatasetBadge, SourceNote } from "@/components/soilcare/badges";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("datasets.guide");
  return { title: t("title"), description: t("lead") };
}

/** Short unit for cards: the part before the first explanation in brackets or semicolon. */
const shortUnit = (u: string) => u.split(/[(;]/)[0].trim();

export default async function GuideIndex() {
  const t = await getTranslations("datasets");
  return (
    <div className="flex flex-col gap-10">
      <div>
        <DatasetBadge kind="real" />
        <h1 className="mt-2 text-2xl font-bold text-ink sm:text-[2rem] sm:leading-tight">{t("guide.title")}</h1>
        <p className="mt-2 max-w-3xl text-ink-2">{t("guide.lead")}</p>
      </div>

      <section aria-labelledby="params-h" className="flex flex-col gap-6">
        <div>
          <h2 id="params-h" className="text-xl font-bold text-ink">
            {t("guide.params")}
          </h2>
          <p className="text-sm text-ink-2">{t("guide.paramsLead", { count: PARAMETERS.length, groups: PARAMETER_CATEGORIES.length })}</p>
        </div>
        {PARAMETER_CATEGORIES.map((cat) => (
          <div key={cat}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-2">{cat}</h3>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {PARAMETERS.filter((p) => p.category === cat).map((p) => (
                <li key={p.id} className="min-w-0">
                  <Link href={`/guide/${p.slug}`} className="flex h-full items-center gap-3 rounded-[12px] border border-border bg-surface px-4 py-3 transition-colors hover:border-border-strong">
                    <span className="inline-flex h-10 min-w-12 shrink-0 items-center justify-center rounded-[8px] bg-sunken px-1.5 text-xs font-bold text-ink">{p.abbreviation.split(" ")[0].slice(0, 6)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug text-ink">{p.name}</span>
                      <span className="block truncate text-xs text-ink-2">{shortUnit(p.unit)}</span>
                      {p.appKey && (
                        <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary-ink">
                          <FileCheck2 className="size-3.5" aria-hidden /> {t("guide.onCard")}
                        </span>
                      )}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section aria-labelledby="crops-h" id="crops" className="flex flex-col gap-4">
        <div>
          <h2 id="crops-h" className="text-xl font-bold text-ink">
            {t("guide.crops")}
          </h2>
          <p className="text-sm text-ink-2">{t("guide.cropsLead", { count: CROP_REFS.length })}</p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CROP_REFS.map((c) => (
            <li key={c.id} className="min-w-0">
              <Link href={`/guide/crops/${c.slug}`} className="flex h-full items-center gap-3 rounded-[12px] border border-border bg-surface px-4 py-3 transition-colors hover:border-border-strong">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary-ink">
                  <Sprout className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug text-ink">{c.name}</span>
                  <span className="tnum block text-xs text-ink-2">
                    {c.category}
                    {c.phMin !== null && ` · pH ${c.phMin}–${c.phMax}`}
                    {c.ecMax !== null && ` · EC < ${c.ecMax}`}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <SourceNote text={t("retrieved", { date: META.retrieved })} />
    </div>
  );
}
