import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, BadgeCheck, ExternalLink, Globe, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getDirectoryLab, OWNERSHIP_KEY } from "@/lib/soilcare";
import { DatasetBadge, SourceNote, Value } from "@/components/soilcare/badges";
import { AddLabButton } from "./add-lab-button";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const lab = getDirectoryLab((await params).id);
  return { title: lab?.name ?? "Lab", description: lab ? [lab.district, lab.state].filter(Boolean).join(", ") : undefined };
}

export default async function DirectoryLabPage({ params }: { params: Promise<{ id: string }> }) {
  const lab = getDirectoryLab((await params).id);
  if (!lab) notFound();
  const [t, user] = await Promise.all([getTranslations("datasets"), getCurrentUser()]);
  const onApp = await prisma.lab.findFirst({ where: { directoryId: lab.id }, select: { code: true } });
  const phones = lab.phone?.split(",").map((p) => p.trim()).filter(Boolean) ?? [];
  const rows: [string, string | null][] = [
    [t("labs.category"), lab.category],
    [t("labs.status"), lab.operatingStatus],
    [t("labs.facilities"), lab.facilities],
    [t("labs.parametersTested"), lab.parameters],
    [t("labs.collection"), lab.collection],
    [t("labs.submission"), lab.submission],
    [t("labs.delivery"), lab.delivery],
    [t("labs.accreditation"), lab.accreditationNo],
  ];

  return (
    <article className="flex max-w-4xl flex-col gap-6">
      <Link href="/labs" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {t("labs.back")}
      </Link>
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <DatasetBadge kind="real" />
          <span className="rounded-full bg-sunken px-2.5 py-1 text-xs font-semibold text-ink-2">{t(`labs.ownerships.${OWNERSHIP_KEY[lab.ownership] ?? "government"}`)}</span>
          {lab.nabl && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2.5 py-1 text-xs font-semibold text-ok">
              <ShieldCheck className="size-3.5" aria-hidden /> {t("labs.nablBadge")}
            </span>
          )}
          {onApp && <span className="rounded-full bg-primary-tint px-2.5 py-1 text-xs font-semibold text-primary-ink">{t("labs.onMitticheck")}</span>}
        </div>
        <h1 className="text-2xl font-bold leading-tight text-ink sm:text-[2rem]">{lab.name}</h1>
        <p className="flex items-start gap-1.5 text-ink-2">
          <MapPin className="mt-1 size-4 shrink-0" aria-hidden />
          <span>
            <Value value={lab.address} />
            {lab.pin && <span className="tnum"> · {lab.pin}</span>}
          </span>
        </p>
        <p className="flex items-start gap-1.5 text-sm text-ink-2">
          <BadgeCheck className={lab.verification === "Verified" ? "mt-0.5 size-4 shrink-0 text-ok" : "mt-0.5 size-4 shrink-0 text-medium"} aria-hidden />
          {t("labs.verifiedNote", { status: lab.verification === "Verified" ? t("labs.verified") : t("labs.partial") })}
        </p>
        {user?.role === "ADMIN" && <AddLabButton directoryId={lab.id} existingCode={onApp?.code ?? null} />}
      </header>

      <section aria-labelledby="contact-h" className="rounded-[12px] border border-border bg-surface p-4 sm:p-5">
        <h2 id="contact-h" className="mb-3 text-base font-semibold text-ink">
          {t("labs.contact")}
        </h2>
        <ul className="flex flex-col gap-1">
          <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Phone className="size-4 text-ink-2" aria-hidden />
            <span className="sr-only">{t("labs.phone")}</span>
            {phones.length ? (
              phones.map((p) => (
                <a key={p} href={`tel:${p.replace(/[^0-9+]/g, "")}`} className="tnum inline-flex min-h-11 items-center font-semibold text-primary-ink underline-offset-4 hover:underline">
                  {p}
                </a>
              ))
            ) : (
              <Value value={null} className="min-h-11 py-2.5" />
            )}
          </li>
          <li className="flex min-h-11 items-center gap-3">
            <Mail className="size-4 text-ink-2" aria-hidden />
            <span className="sr-only">{t("labs.email")}</span>
            {lab.email ? (
              <a href={`mailto:${lab.email}`} className="break-all font-semibold text-primary-ink underline-offset-4 hover:underline">
                {lab.email}
              </a>
            ) : (
              <Value value={null} />
            )}
          </li>
          <li className="flex min-h-11 items-center gap-3">
            <Globe className="size-4 text-ink-2" aria-hidden />
            <span className="sr-only">{t("labs.website")}</span>
            {lab.website ? (
              <a href={lab.website} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-primary-ink underline-offset-4 hover:underline">
                {lab.website.replace(/^https?:\/\//, "")}
              </a>
            ) : (
              <Value value={null} />
            )}
          </li>
        </ul>
        <p className="mt-2 text-xs text-ink-3">{t("labs.coordsNote")}</p>
      </section>

      <dl className="grid gap-x-6 gap-y-4 rounded-[12px] border border-border bg-surface p-4 sm:grid-cols-2 sm:p-5">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{label}</dt>
            <dd className="mt-0.5 break-words text-sm text-ink">
              <Value value={value} />
            </dd>
          </div>
        ))}
      </dl>

      <footer className="flex flex-col gap-1 text-sm">
        {lab.sourceUrl && (
          <a href={lab.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 self-start font-semibold text-primary-ink underline-offset-4 hover:underline">
            <ExternalLink className="size-4" aria-hidden /> {t("viewSource")}
          </a>
        )}
        <SourceNote text={`${lab.id} · ${t("retrieved", { date: lab.retrieved })}`} />
      </footer>
    </article>
  );
}
