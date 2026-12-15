import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BadgeCheck, Building2, ChevronLeft, ChevronRight, MapPin, Phone, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { LAB_OWNERSHIPS, LAB_STATES, LABS, META, OWNERSHIP_KEY, filterLabs } from "@/lib/soilcare";
import { EmptyState } from "@/components/ui/states";
import { Input, Select } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { DatasetBadge, SourceNote } from "@/components/soilcare/badges";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("datasets.labs");
  return { title: t("title"), description: t("lead", { count: LABS.length, states: LAB_STATES.length }) };
}

const PAGE = 24;

export default async function LabDirectory({ searchParams }: { searchParams: Promise<{ q?: string; state?: string; ownership?: string; nabl?: string; page?: string }> }) {
  const sp = await searchParams;
  const t = await getTranslations("datasets");
  const state = LAB_STATES.includes(sp.state ?? "") ? sp.state! : "";
  const ownership = (LAB_OWNERSHIPS as readonly string[]).includes(sp.ownership ?? "") ? sp.ownership! : "";
  const nabl = sp.nabl === "1";
  const q = (sp.q ?? "").slice(0, 80);
  const results = filterLabs({ q, state, ownership, nabl });
  const pages = Math.max(1, Math.ceil(results.length / PAGE));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const shown = results.slice((page - 1) * PAGE, page * PAGE);
  const onApp = new Set((await prisma.lab.findMany({ where: { directoryId: { not: null } }, select: { directoryId: true } })).map((l) => l.directoryId));
  const qs = (p: number) => new URLSearchParams({ ...(q ? { q } : {}), ...(state ? { state } : {}), ...(ownership ? { ownership } : {}), ...(nabl ? { nabl: "1" } : {}), page: String(p) }).toString();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <DatasetBadge kind="real" />
        <h1 className="mt-2 text-2xl font-bold text-ink sm:text-[2rem] sm:leading-tight">{t("labs.title")}</h1>
        <p className="mt-2 max-w-3xl text-ink-2">{t("labs.lead", { count: LABS.length, states: LAB_STATES.length })}</p>
      </div>

      <form method="get" className="grid gap-2 rounded-[12px] border border-border bg-surface p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)_auto_auto]" role="search">
        <div>
          <label htmlFor="lq" className="sr-only">
            {t("labs.search")}
          </label>
          <Input id="lq" name="q" defaultValue={q} placeholder={t("labs.search")} className="h-11 text-sm" />
        </div>
        <div>
          <label htmlFor="lstate" className="sr-only">
            {t("labs.state")}
          </label>
          <Select id="lstate" name="state" defaultValue={state} className="h-11 text-sm">
            <option value="">{t("labs.anyState")}</option>
            {LAB_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="lown" className="sr-only">
            {t("labs.ownership")}
          </label>
          <Select id="lown" name="ownership" defaultValue={ownership} className="h-11 text-sm">
            <option value="">{t("labs.anyOwnership")}</option>
            {LAB_OWNERSHIPS.map((o) => (
              <option key={o} value={o}>
                {t(`labs.ownerships.${OWNERSHIP_KEY[o]}`)}
              </option>
            ))}
          </Select>
        </div>
        <label className="flex min-h-11 items-center gap-2 px-1 text-sm font-semibold text-ink">
          <input type="checkbox" name="nabl" value="1" defaultChecked={nabl} className="size-5 accent-[var(--primary)]" />
          {t("labs.nabl")}
        </label>
        <button type="submit" className={buttonVariants({ className: "h-11" })}>
          {t("labs.apply")}
        </button>
      </form>

      <p className="text-sm font-semibold text-ink-2" aria-live="polite">
        {t("labs.results", { count: results.length })}
      </p>

      {shown.length === 0 ? (
        <EmptyState icon={Building2} title={t("labs.empty")} body={t("labs.emptyBody")} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((l) => (
            <li key={l.id}>
              <Link href={`/labs/${l.id}`} className="flex h-full flex-col gap-2 rounded-[12px] border border-border bg-surface p-4 transition-colors hover:border-border-strong">
                <span className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                  <span className="rounded-full bg-sunken px-2 py-0.5 text-ink-2">{t(`labs.ownerships.${OWNERSHIP_KEY[l.ownership] ?? "government"}`)}</span>
                  {l.nabl && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2 py-0.5 text-ok">
                      <ShieldCheck className="size-3.5" aria-hidden /> {t("labs.nablBadge")}
                    </span>
                  )}
                  {onApp.has(l.id) && <span className="rounded-full bg-primary-tint px-2 py-0.5 text-primary-ink">{t("labs.onMitticheck")}</span>}
                </span>
                <span className="font-semibold leading-snug text-ink">{l.name}</span>
                <span className="flex items-start gap-1.5 text-sm text-ink-2">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {[l.district, l.state].filter(Boolean).join(", ")}
                </span>
                <span className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-2">
                  <span className="inline-flex items-center gap-1">
                    <BadgeCheck className={cn("size-3.5", l.verification === "Verified" ? "text-ok" : "text-medium")} aria-hidden />
                    {l.verification === "Verified" ? t("labs.verified") : t("labs.partial")}
                  </span>
                  {l.phone && (
                    <span className="tnum inline-flex items-center gap-1">
                      <Phone className="size-3.5" aria-hidden /> {l.phone.split(",")[0]}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label={t("labs.results", { count: results.length })} className="flex items-center justify-center gap-2">
          <Link href={`?${qs(page - 1)}`} aria-disabled={page <= 1} className={cn(buttonVariants({ size: "icon-sm", variant: "secondary" }), page <= 1 && "pointer-events-none opacity-50")} aria-label="Previous">
            <ChevronLeft aria-hidden />
          </Link>
          <span className="tnum text-sm text-ink-2">
            {page} / {pages}
          </span>
          <Link href={`?${qs(page + 1)}`} aria-disabled={page >= pages} className={cn(buttonVariants({ size: "icon-sm", variant: "secondary" }), page >= pages && "pointer-events-none opacity-50")} aria-label="Next">
            <ChevronRight aria-hidden />
          </Link>
        </nav>
      )}

      <SourceNote text={t("retrieved", { date: META.retrieved })} />
    </div>
  );
}
