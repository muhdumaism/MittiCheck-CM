import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FileCheck2 } from "lucide-react";
import { getParameter, META } from "@/lib/soilcare";
import { DatasetBadge, SourceNote } from "@/components/soilcare/badges";
import { BackLink, Section, SourceLink } from "@/components/soilcare/detail";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getParameter((await params).slug);
  return { title: p?.name ?? "Soil guide", description: p?.description };
}

export default async function ParameterPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = getParameter((await params).slug);
  if (!p) notFound();
  const t = await getTranslations("datasets");
  const s = (k: string) => t(`guide.sections.${k}`);

  return (
    <article className="flex max-w-4xl flex-col gap-5">
      <BackLink href="/guide" label={t("guide.back")} />
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <DatasetBadge kind="real" />
          <span className="rounded-full bg-sunken px-2.5 py-1 text-xs font-semibold text-ink-2">{p.category}</span>
          {p.appKey && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-tint px-2.5 py-1 text-xs font-semibold text-primary-ink">
              <FileCheck2 className="size-3.5" aria-hidden /> {t("guide.onCard")}
            </span>
          )}
        </div>
        <h1 className="text-2xl font-bold leading-tight text-ink sm:text-[2rem]">
          {p.name} <span className="font-semibold text-ink-2">({p.abbreviation})</span>
        </h1>
        <p className="max-w-prose text-ink-2">{p.description}</p>
      </header>

      <dl className="grid gap-x-6 gap-y-3 rounded-[12px] border border-border bg-surface p-4 sm:grid-cols-2 sm:p-5">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{s("unit")}</dt>
          <dd className="mt-0.5 text-sm text-ink">{p.unit}</dd>
        </div>
        {p.basis && (
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{s("basis")}</dt>
            <dd className="mt-0.5 text-sm text-ink">{p.basis}</dd>
          </div>
        )}
      </dl>

      <Section title={s("classification")}>{p.classification}</Section>
      <Section title={s("ranges")}>{p.ranges}</Section>
      <Section title={s("significance")}>{p.significance}</Section>
      {p.deficiency && (
        <Section title={s("deficiency")} tone="low">
          {p.deficiency}
        </Section>
      )}
      {p.excess && (
        <Section title={s("excess")} tone="medium">
          {p.excess}
        </Section>
      )}
      {p.corrective && (
        <Section title={s("corrective")} tone="ok">
          {p.corrective}
        </Section>
      )}
      {p.crops && <Section title={s("crops")}>{p.crops}</Section>}
      <Section title={s("method")}>{p.method}</Section>
      {p.equipment && <Section title={s("equipment")}>{p.equipment}</Section>}
      {p.reference && <Section title={s("reference")}>{p.reference}</Section>}

      <SourceLink href={p.sourceUrl} label={t("viewSource")} />
      <SourceNote text={`${p.id} · ${t("retrieved", { date: META.retrieved })}`} />
    </article>
  );
}
