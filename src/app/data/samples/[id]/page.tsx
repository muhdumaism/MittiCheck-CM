import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DEFAULT_SOIL_RANGES } from "@/config/soil-ranges";
import { flagKey, getSample, META, parameterForKey } from "@/lib/soilcare";
import { rateParameter, toneFor } from "@/lib/soil/ratings";
import { RatingPill } from "@/components/soil/rating-pill";
import { DatasetBadge, SourceNote, Value } from "@/components/soilcare/badges";
import { BackLink, SourceLink } from "@/components/soilcare/detail";
import Link from "next/link";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const s = getSample((await params).id);
  return { title: s ? `${s.id} · ${s.state}` : "Sample" };
}

export default async function SamplePage({ params }: { params: Promise<{ id: string }> }) {
  const s = getSample((await params).id);
  if (!s) notFound();
  const [t, tAll] = await Promise.all([getTranslations("datasets"), getTranslations()]);
  const facts: [string, string | null][] = [
    [t("data.sample.location"), [s.location, s.district, s.state].filter(Boolean).join(", ")],
    [t("data.sample.institution"), s.institution],
    [t("data.sample.collected"), s.collected],
    [t("data.sample.depth"), s.depth],
    [t("data.sample.soilType"), s.soilType],
    [t("data.sample.landUse"), s.crop],
    [t("data.sample.coords"), s.lat !== null && s.lng !== null ? `${s.lat}, ${s.lng}` : null],
    [t("license"), s.license],
  ];

  return (
    <article className="flex max-w-5xl flex-col gap-5">
      <BackLink href="/data#samples" label={t("data.sample.back")} />
      <header className="flex flex-col gap-2">
        <DatasetBadge kind="real" />
        <h1 className="tnum text-2xl font-bold text-ink sm:text-[2rem]">
          {s.id}
          {s.originalId && <span className="ml-2 text-base font-normal text-ink-2">({s.originalId})</span>}
        </h1>
        <p className="text-ink-2">{s.source}</p>
      </header>

      <dl className="grid gap-x-6 gap-y-3 rounded-[12px] border border-border bg-surface p-4 sm:grid-cols-2 sm:p-5">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{label}</dt>
            <dd className="mt-0.5 break-words text-sm text-ink">
              <Value value={value} />
            </dd>
          </div>
        ))}
      </dl>

      <div className="relative min-w-0 overflow-x-auto rounded-[12px] border border-border bg-surface">
        <table className="w-full min-w-[820px] text-sm">
          <caption className="sr-only">{s.id}</caption>
          <thead className="border-b border-border bg-sunken text-left text-xs font-semibold uppercase tracking-wide text-ink-2">
            <tr>
              <th scope="col" className="px-3 py-2.5">{t("data.sample.parameter")}</th>
              <th scope="col" className="px-3 py-2.5">{t("data.sample.measured")}</th>
              <th scope="col" className="px-3 py-2.5">{t("data.sample.standardised")}</th>
              <th scope="col" className="px-3 py-2.5">{t("data.sample.rating")}</th>
              <th scope="col" className="px-3 py-2.5">{t("data.sample.flag")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {s.measurements.map((m, i) => {
              const param = m.key ? parameterForKey(m.key) : null;
              const rating = m.key && m.std ? rateParameter(m.key, m.std.value) : null;
              const k = flagKey(m.flag);
              return (
                <tr key={`${m.param}-${i}`}>
                  <th scope="row" className="px-3 py-2.5 text-left font-semibold text-ink">
                    {param ? (
                      <Link href={`/guide/${param.slug}`} className="underline-offset-4 hover:underline">
                        {m.key ? tAll(`params.${m.key}`) : m.param}
                      </Link>
                    ) : (
                      m.param.replace(/_/g, " ")
                    )}
                    {m.method && <span className="block text-xs font-normal text-ink-2">{m.method}</span>}
                  </th>
                  <td className="tnum px-3 py-2.5 text-ink">
                    {m.value} <span className="text-ink-2">{m.unit}</span>
                  </td>
                  <td className="tnum px-3 py-2.5">
                    {m.std ? (
                      <>
                        <span className="font-semibold text-ink">
                          {m.std.value} {m.std.unit}
                        </span>
                        {m.std.note && <span className="block text-xs text-ink-2">{m.std.note}</span>}
                      </>
                    ) : (
                      <span className="text-ink-3">{t("data.sample.notCompared")}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">{rating && m.key ? <RatingPill rating={rating} tone={toneFor(m.key, rating, DEFAULT_SOIL_RANGES)} size="sm" /> : <span className="text-ink-3">—</span>}</td>
                  <td className="px-3 py-2.5">
                    <span className={cn("text-xs font-semibold", k === "pass" ? "text-ok" : k === "anomaly" || k === "total" ? "text-medium" : "text-ink-2")}>{t(`data.flagNames.${k}`)}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <SourceLink href={s.sourceUrl} label={t("viewSource")} />
      <SourceNote text={t("retrieved", { date: META.retrieved })} />
    </article>
  );
}
