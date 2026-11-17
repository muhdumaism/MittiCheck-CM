import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { FlaskConical } from "lucide-react";
import { requirePageUser, getLabScope } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { StatusBadge } from "@/components/booking/status";
import { buttonVariants } from "@/components/ui/button";
import { daysBetween } from "@/lib/time";
import { formatDateTime } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("results") };
}

export default async function ResultsQueue() {
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const scope = await getLabScope(user);
  const queue = await prisma.booking.findMany({
    where: { status: { in: ["SAMPLE_COLLECTED", "IN_TESTING"] }, ...(scope ? { slot: { labId: scope } } : {}) },
    include: { farmer: true, testType: true, sample: true, slot: { include: { lab: true } }, reports: { where: { publishedAt: null }, select: { id: true } } },
    orderBy: { sample: { collectedAt: "asc" } },
  });
  const now = new Date();

  return (
    <div>
      <PageHeader
        title={t("admin.results.title")}
        description={t("admin.results.description", { count: queue.length })}
        actions={
          queue[0] && (
            <Link href={`/admin/results/${queue[0].id}`} className={buttonVariants({})}>
              <FlaskConical aria-hidden /> {t("admin.results.startNext")}
            </Link>
          )
        }
      />
      {queue.length === 0 ? (
        <EmptyState icon={FlaskConical} title={t("admin.results.empty")} body={t("admin.results.emptyBody")} action={{ label: t("admin.nav.checkin"), href: "/admin/checkin" }} />
      ) : (
        <div className="relative min-w-0 overflow-x-auto rounded-[10px] border border-border bg-surface">
          <table className="w-full min-w-[720px] text-sm">
            <caption className="sr-only">{t("admin.results.title")}</caption>
            <thead className="border-b border-border bg-sunken text-left text-xs font-semibold uppercase tracking-wide text-ink-2">
              <tr>
                <th scope="col" className="px-3 py-2.5">{t("reports.sampleCode")}</th>
                <th scope="col" className="px-3 py-2.5">{t("admin.bookings.farmer")}</th>
                <th scope="col" className="px-3 py-2.5">{t("admin.bookings.test")}</th>
                <th scope="col" className="px-3 py-2.5">{t("reports.collected")}</th>
                <th scope="col" className="px-3 py-2.5">{t("admin.bookings.status")}</th>
                <th scope="col" className="px-3 py-2.5"><span className="sr-only">{t("common.actions")}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {queue.map((b) => {
                const age = b.sample ? daysBetween(b.sample.collectedAt, now) : 0;
                const overdue = age > b.testType.turnaroundDays;
                return (
                  <tr key={b.id}>
                    <td className="tnum whitespace-nowrap px-3 py-2.5 font-semibold text-ink">
                      {b.sample?.sampleCode}
                      <span className="block text-xs font-normal text-ink-2">{b.code}</span>
                    </td>
                    <td className="px-3 py-2.5 text-ink">{b.farmer.name}</td>
                    <td className="px-3 py-2.5 text-ink-2">{locale === "hi" ? b.testType.nameHi : b.testType.name}</td>
                    <td className="tnum px-3 py-2.5 text-ink-2">
                      {b.sample ? formatDateTime(b.sample.collectedAt, locale) : "—"}
                      {overdue && <span className="block text-xs font-semibold text-low">{t("admin.results.overdue", { days: Math.floor(age) })}</span>}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={b.status} />
                      {b.reports.length > 0 && <span className="ml-2 text-xs font-semibold text-medium">{t("admin.results.draft")}</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Link href={`/admin/results/${b.id}`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
                        {t("admin.results.enter")}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
