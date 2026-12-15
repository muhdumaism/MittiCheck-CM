import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getCropRef, META } from "@/lib/soilcare";
import { DatasetBadge, SourceNote } from "@/components/soilcare/badges";
import { BackLink, Section, SourceLink } from "@/components/soilcare/detail";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = getCropRef((await params).slug);
  return { title: c?.name ?? "Crop", description: c ? `${c.category} · pH ${c.phRange}` : undefined };
}

export default async function CropPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = getCropRef((await params).slug);
  if (!c) notFound();
  const t = await getTranslations("datasets");
  const s = (k: string) => t(`guide.crop.${k}`);

  return (
    <article className="flex max-w-4xl flex-col gap-5">
      <BackLink href="/guide#crops" label={t("guide.allCrops")} />
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <DatasetBadge kind="real" />
          <span className="rounded-full bg-sunken px-2.5 py-1 text-xs font-semibold text-ink-2">{c.category}</span>
        </div>
        <h1 className="text-2xl font-bold leading-tight text-ink sm:text-[2rem]">{c.name}</h1>
        {c.scientificName && <p className="italic text-ink-2">{c.scientificName}</p>}
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-[12px] border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">{s("ph")}</p>
          {c.phMin !== null && <p className="tnum mt-1 text-2xl font-bold text-ink">{`${c.phMin} – ${c.phMax}`}</p>}
          <p className="mt-1 text-sm text-ink-2">{c.phRange}</p>
        </div>
        <div className="rounded-[12px] border border-border bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">{s("ec")}</p>
          {c.ecMax !== null && <p className="tnum mt-1 text-2xl font-bold text-ink">{`< ${c.ecMax} dS/m`}</p>}
          <p className="mt-1 text-sm text-ink-2">{c.ecLimit}</p>
        </div>
      </div>

      {c.soils && <Section title={s("soils")}>{c.soils}</Section>}
      {c.npk && <Section title={s("npk")}>{c.npk}</Section>}
      {c.fertiliser && (
        <Section title={s("fertiliser")} tone="ok">
          {c.fertiliser}
        </Section>
      )}
      {c.micronutrients && <Section title={s("micro")}>{c.micronutrients}</Section>}
      {c.symptoms && (
        <Section title={s("symptoms")} tone="low">
          {c.symptoms}
        </Section>
      )}
      {c.amendments && <Section title={s("amendments")}>{c.amendments}</Section>}
      {c.irrigation && <Section title={s("irrigation")}>{c.irrigation}</Section>}
      {c.notes && <Section title={s("notes")}>{c.notes}</Section>}
      {c.states && <Section title={s("states")}>{c.states}</Section>}
      {c.reference && <Section title={t("guide.sections.reference")}>{c.reference}</Section>}

      <SourceLink href={c.sourceUrl} label={t("viewSource")} />
      <SourceNote text={`${c.id} · ${t("retrieved", { date: META.retrieved })}`} />
    </article>
  );
}
