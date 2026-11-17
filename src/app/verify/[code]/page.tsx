import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { BadgeCheck, SearchX, TriangleAlert } from "lucide-react";
import { prisma } from "@/lib/db";
import { getLanguageNames } from "@/i18n/language-names";
import { maskPhone } from "@/lib/phone";
import { getSoilRanges } from "@/lib/settings";
import { PARAMETER_KEYS, toneFor, type SoilRatings } from "@/lib/soil/ratings";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { RatingPill } from "@/components/soil/rating-pill";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("verify");
  return { title: t("title"), description: t("metaDescription"), robots: { index: false } };
}

export default async function VerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = decodeURIComponent(raw).trim().toUpperCase();
  const [t, locale, names, ranges] = await Promise.all([getTranslations(), getLocale(), getLanguageNames(), getSoilRanges()]);
  const report = await prisma.report.findUnique({
    where: { verifyCode: code },
    include: { booking: { include: { farmer: true, farm: true, testType: true, slot: { include: { lab: true } } } } },
  });
  const valid = report && report.publishedAt;
  const latest = valid && !report.isCurrent ? await prisma.report.findFirst({ where: { bookingId: report.bookingId, isCurrent: true }, select: { version: true } }) : null;
  const ratings = (report?.ratings ?? {}) as SoilRatings;

  return (
    <div className="min-h-dvh">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Brand label={t("meta.appName")} />
          <LanguageSwitcher names={names} />
        </div>
      </header>
      <main id="main" className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-ink-2">{t("verify.title")}</p>
        {!valid ? (
          <div className="flex items-start gap-3 rounded-[10px] border border-low/30 bg-low-bg p-5" role="alert">
            <SearchX className="mt-0.5 size-6 shrink-0 text-low" aria-hidden />
            <div>
              <h1 className="text-xl font-bold text-ink">{t("verify.notFound")}</h1>
              <p className="mt-1 text-ink-2">{t("verify.notFoundBody", { code })}</p>
            </div>
          </div>
        ) : (
          <>
            {latest ? (
              <div className="flex items-start gap-3 rounded-[10px] border border-medium/30 bg-medium-bg p-5">
                <TriangleAlert className="mt-0.5 size-6 shrink-0 text-medium" aria-hidden />
                <div>
                  <h1 className="text-xl font-bold text-ink">{t("verify.superseded")}</h1>
                  <p className="mt-1 text-ink-2">{t("verify.supersededBody", { version: latest.version })}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-[10px] border border-ok/30 bg-ok-bg p-5">
                <BadgeCheck className="mt-0.5 size-7 shrink-0 text-ok" aria-hidden />
                <div>
                  <h1 className="text-xl font-bold text-ink" data-testid="verify-genuine">
                    {t("verify.genuine")}
                  </h1>
                  <p className="mt-1 text-ink-2">{t("verify.genuineBody")}</p>
                </div>
              </div>
            )}
            <dl className="grid gap-4 rounded-[10px] border border-border bg-surface p-5 sm:grid-cols-2">
              <Item label={t("verify.issuedBy")} value={report.booking.slot.lab.name} sub={`${report.booking.slot.lab.district}, ${report.booking.slot.lab.state}`} />
              <Item label={t("verify.issuedOn")} value={formatDate(report.publishedAt!, locale, { day: "numeric", month: "long", year: "numeric" })} sub={t("reports.version", { version: report.version })} />
              <Item label={t("verify.reportNo")} value={`${report.booking.code}/${report.verifyCode}`} />
              <Item label={t("verify.farmer")} value={report.booking.farmer.name} sub={`${maskPhone(report.booking.farmer.phone)} · ${report.booking.farm.village}`} />
            </dl>
            <section aria-labelledby="summary" className="rounded-[10px] border border-border bg-surface p-5">
              <h2 id="summary" className="mb-3 text-base font-semibold text-ink">
                {t("verify.summary")} · {locale === "hi" ? report.booking.testType.nameHi : report.booking.testType.name}
              </h2>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-2 min-[440px]:grid-cols-2">
                {PARAMETER_KEYS.filter((k) => ratings[k]).map((k) => (
                  <li key={k} className="flex items-center justify-between gap-2 border-b border-border pb-2">
                    <span className="text-sm text-ink">{t(`params.${k}`)}</span>
                    <RatingPill rating={ratings[k]!} tone={toneFor(k, ratings[k]!, ranges)} size="sm" />
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
        <Link href="/#verify" className={buttonVariants({ variant: "secondary", className: "self-start" })}>
          {t("verify.checkAnother")}
        </Link>
      </main>
    </div>
  );
}

function Item({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{label}</dt>
      <dd className="tnum mt-0.5 font-semibold text-ink">{value}</dd>
      {sub && <dd className="tnum text-sm text-ink-2">{sub}</dd>}
    </div>
  );
}
