import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Download, ExternalLink } from "lucide-react";
import { DEFAULT_SOIL_RANGES, type ParamKey } from "@/config/soil-ranges";
import { bandDistribution, COMPARABLE_COUNT, flagKey, META, SAMPLE_SOURCES, SAMPLE_STATES, SAMPLES, sampleValue } from "@/lib/soilcare";
import { DatasetBadge, SourceNote } from "@/components/soilcare/badges";
import { Select } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("datasets.data");
  return { title: t("title") };
}

const KEY_PARAMS: ParamKey[] = ["ph", "ec", "oc", "n", "p", "k", "s", "zn", "fe"];
const TONE_BG = { low: "bg-low", medium: "bg-medium", ok: "bg-ok" } as const;
const fmt = (v: number | null, dp = 2) => (v === null ? "—" : Number(v.toFixed(dp)).toString());
const kb = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default async function SoilData({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const sp = await searchParams;
  const [t, tAll, locale] = await Promise.all([getTranslations("datasets"), getTranslations(), getLocale()]);
  const state = SAMPLE_STATES.some(([s]) => s === sp.state) ? sp.state! : "";
  const rows = SAMPLES.filter((s) => !state || s.state === state);
  const maxState = SAMPLE_STATES[0]?.[1] ?? 1;
  const flags = Object.entries(META.flagCounts).sort((a, b) => b[1] - a[1]);
  const totalMeasurements = META.counts.measurements;
  const nf = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN");

  return (
    <div className="flex flex-col gap-10">
      <div>
        <DatasetBadge kind="real" />
        <h1 className="mt-2 text-2xl font-bold text-ink sm:text-[2rem] sm:leading-tight">{t("data.title")}</h1>
        <p className="mt-2 max-w-3xl text-ink-2">
          {t("data.lead", { samples: SAMPLES.length, measurements: totalMeasurements, studies: SAMPLE_SOURCES.length, states: SAMPLE_STATES.length })}
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          [t("data.tiles.samples"), SAMPLES.length],
          [t("data.tiles.measurements"), totalMeasurements],
          [t("data.tiles.states"), SAMPLE_STATES.length],
          [t("data.tiles.comparable"), COMPARABLE_COUNT],
        ].map(([label, value]) => (
          <li key={String(label)} className="rounded-[12px] border border-border bg-surface p-4">
            <p className="tnum text-2xl font-bold text-ink">{nf.format(Number(value))}</p>
            <p className="text-sm text-ink-2">{label}</p>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section aria-labelledby="by-state" className="rounded-[12px] border border-border bg-surface p-4 sm:p-5">
          <h2 id="by-state" className="mb-4 text-base font-semibold text-ink">
            {t("data.byState")}
          </h2>
          <ul className="flex flex-col gap-2.5">
            {SAMPLE_STATES.map(([s, n]) => (
              <li key={s} className="grid grid-cols-[7.5rem_minmax(0,1fr)_2rem] items-center gap-2 text-sm">
                <Link href={`/data?state=${encodeURIComponent(s)}#samples`} className="truncate text-ink underline-offset-4 hover:underline">
                  {s}
                </Link>
                <span className="h-3 overflow-hidden rounded-full bg-sunken" aria-hidden>
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${(n / maxState) * 100}%` }} />
                </span>
                <span className="tnum text-right font-semibold text-ink">{n}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="dist" className="rounded-[12px] border border-border bg-surface p-4 sm:p-5">
          <h2 id="dist" className="text-base font-semibold text-ink">
            {t("data.distribution")}
          </h2>
          <p className="mb-4 text-sm text-ink-2">{t("data.distributionLead")}</p>
          <ul className="flex flex-col gap-4">
            {KEY_PARAMS.map((key) => {
              const d = bandDistribution(key);
              if (!d.total) return null;
              return (
                <li key={key}>
                  <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                    <span className="font-semibold text-ink">{tAll(`params.${key}`)}</span>
                    <span className="tnum text-xs text-ink-2">
                      {t("data.comparableCount", { count: d.total })} · {t("data.median", { value: `${fmt(d.median)} ${DEFAULT_SOIL_RANGES[key].unit}`.trim() })}
                    </span>
                  </div>
                  <div className="flex h-4 overflow-hidden rounded-full bg-sunken" role="img" aria-label={d.bands.filter((b) => b.count).map((b) => `${tAll(`ratings.${b.rating}`)}: ${b.count}`).join(", ")}>
                    {d.bands.map((b) =>
                      b.count ? <span key={b.rating} className={cn("h-full border-r border-surface last:border-0", TONE_BG[b.tone])} style={{ width: `${(b.count / d.total) * 100}%` }} title={`${tAll(`ratings.${b.rating}`)}: ${b.count}`} /> : null,
                    )}
                  </div>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-ink-2">
                    {d.bands
                      .filter((b) => b.count)
                      .map((b) => (
                        <span key={b.rating} className="tnum inline-flex items-center gap-1">
                          <span className={cn("size-2 rounded-full", TONE_BG[b.tone])} aria-hidden />
                          {tAll(`ratings.${b.rating}`)} {Math.round((b.count / d.total) * 100)}%
                        </span>
                      ))}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section aria-labelledby="flags" className="rounded-[12px] border border-border bg-surface p-4 sm:p-5">
        <h2 id="flags" className="text-base font-semibold text-ink">
          {t("data.flags")}
        </h2>
        <p className="mb-4 max-w-3xl text-sm text-ink-2">{t("data.flagsLead")}</p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {flags.map(([flag, n]) => {
            const k = flagKey(flag);
            return (
              <li key={flag} className={cn("rounded-[10px] border px-3 py-2.5", k === "pass" ? "border-ok/30 bg-ok-bg" : k === "anomaly" || k === "total" ? "border-medium/30 bg-medium-bg" : "border-border bg-sunken/50")}>
                <p className="tnum text-lg font-bold text-ink">
                  {n} <span className="text-sm font-normal text-ink-2">({Math.round((n / totalMeasurements) * 1000) / 10}%)</span>
                </p>
                <p className="text-sm font-semibold text-ink">{t(`data.flagNames.${k}`)}</p>
                <p className="break-all font-mono text-[11px] text-ink-3">{flag}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="samples-h" id="samples" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="samples-h" className="text-xl font-bold text-ink">
            {t("data.samples")} <span className="tnum text-base font-normal text-ink-2">({rows.length})</span>
          </h2>
          <form method="get" action="/data#samples" className="flex flex-wrap items-center gap-2">
            <label htmlFor="ds-state" className="text-sm font-semibold text-ink-2">
              {t("data.filterState")}
            </label>
            <Select id="ds-state" name="state" defaultValue={state} className="h-10 w-48 text-sm">
              <option value="">{t("data.anyState")}</option>
              {SAMPLE_STATES.map(([s]) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <button type="submit" className={buttonVariants({ size: "sm", variant: "secondary", className: "h-10" })}>
              {t("labs.apply")}
            </button>
          </form>
        </div>
        <div className="relative min-w-0 overflow-x-auto rounded-[12px] border border-border bg-surface">
          <table className="w-full min-w-[760px] text-sm">
            <caption className="sr-only">{t("data.samples")}</caption>
            <thead className="border-b border-border bg-sunken text-left text-xs font-semibold uppercase tracking-wide text-ink-2">
              <tr>
                <th scope="col" className="px-3 py-2.5">{t("data.cols.id")}</th>
                <th scope="col" className="px-3 py-2.5">{t("data.cols.location")}</th>
                <th scope="col" className="px-3 py-2.5">{t("data.cols.soil")}</th>
                <th scope="col" className="px-3 py-2.5 text-right">pH</th>
                <th scope="col" className="px-3 py-2.5 text-right">OC %</th>
                <th scope="col" className="px-3 py-2.5 text-right">N</th>
                <th scope="col" className="px-3 py-2.5 text-right">P</th>
                <th scope="col" className="px-3 py-2.5 text-right">K</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((s) => (
                <tr key={s.id} className="hover:bg-sunken/60">
                  <td className="whitespace-nowrap px-3 py-2">
                    <Link href={`/data/samples/${s.id}`} className="tnum font-semibold text-primary-ink underline-offset-4 hover:underline">
                      {s.id}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-ink">
                    {[s.location, s.district].filter(Boolean).join(", ")}
                    <span className="block text-xs text-ink-2">{s.state}</span>
                  </td>
                  <td className="px-3 py-2 text-ink-2">{s.soilType ?? "—"}</td>
                  {(["ph", "oc", "n", "p", "k"] as ParamKey[]).map((k) => (
                    <td key={k} className="tnum px-3 py-2 text-right text-ink">
                      {fmt(sampleValue(s, k), k === "n" || k === "k" ? 0 : k === "p" ? 1 : 2)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-ink-2">{t("data.tableNote")}</p>
      </section>

      <section aria-labelledby="sources-h" className="flex flex-col gap-3">
        <h2 id="sources-h" className="text-xl font-bold text-ink">
          {t("data.sources")}
        </h2>
        <ul className="divide-y divide-border overflow-hidden rounded-[12px] border border-border bg-surface">
          {SAMPLE_SOURCES.map((src) => (
            <li key={src.source} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{src.source}</p>
                <p className="text-xs text-ink-2">
                  {src.states.join(", ")} · {src.count} · {t("license")}: {src.license ?? t("notAvailable")}
                </p>
              </div>
              {src.url && (
                <a href={src.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">
                  <ExternalLink className="size-4" aria-hidden /> {t("viewSource")}
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="repos-h" className="flex flex-col gap-3">
        <div>
          <h2 id="repos-h" className="text-xl font-bold text-ink">
            {t("data.repositories")}
          </h2>
          <p className="text-sm text-ink-2">{t("data.repositoriesLead")}</p>
        </div>
        <ul className="grid gap-2 md:grid-cols-2">
          {META.repositories.map((r) => (
            <li key={r.url} className="min-w-0">
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex h-full flex-col gap-1 rounded-[12px] border border-border bg-surface px-4 py-3 transition-colors hover:border-border-strong">
                <span className="text-sm font-semibold text-ink">{r.name}</span>
                <span className="text-xs text-ink-2">
                  {t("license")}: {r.license}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="files-h" className="flex flex-col gap-3">
        <div>
          <h2 id="files-h" className="text-xl font-bold text-ink">
            {t("files")}
          </h2>
          <p className="text-sm text-ink-2">{t("filesLead")}</p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {META.files.map((f) => (
            <li key={f.file} className="min-w-0">
              <a href={`/datasets/soilcare/${f.file}`} download className="flex h-full items-center gap-3 rounded-[12px] border border-border bg-surface px-4 py-3 transition-colors hover:border-border-strong">
                <Download className="size-5 shrink-0 text-primary-ink" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{f.label}</span>
                  <span className="block truncate text-xs text-ink-2">
                    {f.dataset !== "-" ? `Dataset ${f.dataset} · ` : ""}
                    {f.file} · {kb(f.bytes)}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <SourceNote text={t("retrieved", { date: META.retrieved })} />
    </div>
  );
}
