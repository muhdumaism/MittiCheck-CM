import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronRight, FileText } from "lucide-react";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getSoilRanges } from "@/lib/settings";
import { PARAMETER_KEYS, toneFor, type RatingKey } from "@/lib/soil/ratings";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { TonePill } from "@/components/soil/rating-pill";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("reports");
  return { title: t("title") };
}

export default async function ReportsPage() {
  const user = await requirePageUser(["FARMER"]);
  const [t, locale, ranges] = await Promise.all([getTranslations(), getLocale(), getSoilRanges()]);
  const reports = await prisma.report.findMany({
    where: { isCurrent: true, publishedAt: { not: null }, booking: { farmerId: user.id } },
    include: { booking: { include: { farm: true, testType: true, slot: { include: { lab: true } } } } },
    orderBy: { publishedAt: "desc" },
  });

  return (
    <div>
      <PageHeader title={t("reports.title")} />
      {reports.length === 0 ? (
        <EmptyState icon={FileText} title={t("reports.empty")} body={t("reports.emptyBody")} action={{ label: t("home.bookNew"), href: "/app/book" }} />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[10px] border border-border bg-surface">
          {reports.map((r) => {
            const ratings = r.ratings as Record<string, RatingKey>;
            const counts = { low: 0, medium: 0, ok: 0 };
            for (const k of PARAMETER_KEYS) if (ratings[k]) counts[toneFor(k, ratings[k], ranges)]++;
            return (
              <li key={r.id}>
                <Link href={`/app/reports/${r.id}`} className="flex items-center gap-3 px-4 py-4 transition-colors hover:bg-sunken sm:px-5">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[8px] bg-primary-tint text-primary-ink">
                    <FileText className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{r.booking.farm.label}</span>
                    <span className="block text-sm text-ink-2">
                      {t("reports.published", { date: formatDate(r.publishedAt!, locale) })} · {locale === "hi" ? r.booking.testType.nameHi : r.booking.testType.name}
                    </span>
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {counts.low > 0 && <TonePill tone="low">{`${counts.low} ${t("ratings.low")}`}</TonePill>}
                      {counts.medium > 0 && <TonePill tone="medium">{`${counts.medium} ${t("ratings.medium")}`}</TonePill>}
                      {counts.ok > 0 && <TonePill tone="ok">{`${counts.ok} ${t("ratings.sufficient")}`}</TonePill>}
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
