import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CalendarPlus, ChevronDown, ChevronRight, FileText, MapPin } from "lucide-react";
import { requirePageUser } from "@/lib/auth/session";
import { getFarmerHome } from "@/lib/queries/farmer";
import { getSoilRanges } from "@/lib/settings";
import { PARAMETER_KEYS, toneFor, type RatingKey } from "@/lib/soil/ratings";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { StatusBadge, StatusStepper } from "@/components/booking/status";
import { RatingPill, TonePill } from "@/components/soil/rating-pill";
import { NotificationList } from "@/components/farmer/notification-list";
import { localizeNotification } from "@/lib/notification-text";
import { cn, formatDate, formatTime } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("home") };
}

const cardClass = "flex h-full flex-col overflow-hidden rounded-[12px] border border-border bg-surface";
const footerLink = "mt-auto flex min-h-12 items-center justify-between gap-2 border-t border-border px-4 text-sm font-semibold text-primary-ink transition-colors hover:bg-sunken sm:px-5";

export default async function FarmerHome() {
  const user = await requirePageUser(["FARMER"]);
  const [t, locale, ranges] = await Promise.all([getTranslations(), getLocale(), getSoilRanges()]);
  const { upcoming, latestReport, notifications, activeCount } = await getFarmerHome(user.id);

  const ratings = (latestReport?.ratings ?? {}) as Record<string, RatingKey>;
  const rated = PARAMETER_KEYS.filter((k) => ratings[k]).map((k) => ({ key: k, rating: ratings[k], tone: toneFor(k, ratings[k], ranges) }));
  const toneOrder = { low: 0, medium: 1, ok: 2 } as const;
  rated.sort((a, b) => toneOrder[a.tone] - toneOrder[b.tone]);
  const counts = { low: rated.filter((r) => r.tone === "low").length, medium: rated.filter((r) => r.tone === "medium").length, ok: rated.filter((r) => r.tone === "ok").length };
  const attention = rated.filter((r) => r.tone !== "ok");
  const updates = notifications.slice(0, 2).map((raw) => localizeNotification(raw, t, locale));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-ink sm:text-2xl">{t("home.greeting", { name: user.name.split(" ")[0] })}</h1>
        <Link href="/app/book" className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
          <CalendarPlus aria-hidden /> {t("home.bookNew")}
        </Link>
      </div>
      {activeCount >= 3 && <p className="rounded-[8px] border border-medium/30 bg-medium-bg px-4 py-3 text-sm text-ink">{t("home.activeLimit", { count: activeCount })}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Next soil test: the when/where up front, everything else behind "More details". */}
        <section aria-labelledby="next-booking">
          {upcoming ? (
            <div className={cardClass}>
              <div className="flex flex-col gap-3 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 id="next-booking" className="text-sm font-semibold text-ink-2">
                    {t("home.nextBooking")}
                  </h2>
                  <StatusBadge status={upcoming.status} />
                </div>
                <div>
                  <p className="tnum text-lg font-bold leading-snug text-ink">
                    {formatDate(upcoming.slot.date, locale, { weekday: "short", day: "numeric", month: "short" })}
                    <span className="font-semibold text-ink-2"> · {formatTime(upcoming.slot.startTime, locale)}</span>
                  </p>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-ink-2">
                    <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span className="line-clamp-1">{upcoming.slot.lab.name}</span>
                  </p>
                </div>
                <StatusStepper status={upcoming.status} compact />
                <details className="group">
                  <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden">
                    {t("home.moreDetails")}
                    <ChevronDown className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
                  </summary>
                  <dl className="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
                    <dt className="text-ink-2">{t("bookings.when")}</dt>
                    <dd className="tnum text-ink">
                      {formatTime(upcoming.slot.startTime, locale)} – {formatTime(upcoming.slot.endTime, locale)}
                    </dd>
                    <dt className="text-ink-2">{t("bookings.field")}</dt>
                    <dd className="text-ink">{upcoming.farm.label}</dd>
                    <dt className="text-ink-2">{t("bookings.test")}</dt>
                    <dd className="text-ink">{locale === "hi" ? upcoming.testType.nameHi : upcoming.testType.name}</dd>
                    <dt className="text-ink-2">{t("bookings.code")}</dt>
                    <dd className="tnum font-semibold text-ink">{upcoming.code}</dd>
                  </dl>
                  <p className="mt-3 rounded-[8px] bg-sunken px-3 py-2 text-sm text-ink-2">{t(`status.desc.${upcoming.status}`)}</p>
                </details>
              </div>
              <Link href={`/app/bookings?highlight=${upcoming.id}`} className={footerLink}>
                {t("home.viewBooking")} <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
          ) : (
            <EmptyState icon={CalendarPlus} title={t("home.noUpcoming")} body={t("home.noUpcomingBody")} className="h-full" />
          )}
        </section>

        {/* Latest report: counts + only what needs attention; the full list lives on the report page. */}
        <section aria-labelledby="latest-report">
          {latestReport ? (
            <div className={cardClass}>
              <div className="flex flex-col gap-3 p-4 sm:p-5">
                <div>
                  <h2 id="latest-report" className="text-sm font-semibold text-ink-2">
                    {t("home.latestReport")}
                  </h2>
                  <p className="mt-0.5 text-base font-bold text-ink">
                    {latestReport.booking.farm.label}
                    <span className="font-normal text-ink-2"> · {formatDate(latestReport.publishedAt!, locale, { day: "numeric", month: "short" })}</span>
                  </p>
                </div>
                <p className="flex flex-wrap gap-1.5">
                  {counts.low > 0 && <TonePill tone="low">{t("home.countLow", { count: counts.low })}</TonePill>}
                  {counts.medium > 0 && <TonePill tone="medium">{t("home.countMedium", { count: counts.medium })}</TonePill>}
                  {counts.ok > 0 && <TonePill tone="ok">{t("home.countOk", { count: counts.ok })}</TonePill>}
                </p>
                {attention.length > 0 ? (
                  <div>
                    <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-2">{t("home.needsAttention")}</h3>
                    <ul className="divide-y divide-border">
                      {attention.slice(0, 3).map((r) => (
                        <li key={r.key} className="flex min-h-10 items-center justify-between gap-2">
                          <span className="truncate text-sm text-ink">{t(`params.${r.key}`)}</span>
                          <RatingPill rating={r.rating} tone={r.tone} size="sm" />
                        </li>
                      ))}
                    </ul>
                    {attention.length > 3 && <p className="mt-1 text-sm text-ink-2">{t("home.moreAttention", { count: attention.length - 3 })}</p>}
                  </div>
                ) : (
                  <p className="text-sm text-ink-2">{t("home.allFine")}</p>
                )}
              </div>
              <Link href={`/app/reports/${latestReport.id}`} className={footerLink}>
                <span className="inline-flex items-center gap-2">
                  <FileText className="size-4" aria-hidden /> {t("home.openReport")}
                </span>
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
          ) : (
            <EmptyState icon={FileText} title={t("home.noReport")} body={t("home.noReportBody")} className="h-full" />
          )}
        </section>
      </div>

      {/* Updates: newest two, one line each. */}
      {updates.length > 0 && (
        <section aria-labelledby="updates">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="updates" className="text-base font-bold text-ink">
              {t("home.notifications")}
            </h2>
            <Link href="/app/notifications" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">
              {t("common.seeAll")}
            </Link>
          </div>
          <NotificationList compact items={updates.map((n) => ({ id: n.id, title: n.title, body: n.body, link: n.link, createdAt: n.createdAt.toISOString(), readAt: n.readAt?.toISOString() ?? null }))} />
        </section>
      )}
    </div>
  );
}
