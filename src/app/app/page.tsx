import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, CalendarPlus, FileText, MapPin, Clock } from "lucide-react";
import { requirePageUser } from "@/lib/auth/session";
import { getFarmerHome } from "@/lib/queries/farmer";
import { getSoilRanges } from "@/lib/settings";
import { PARAMETER_KEYS, toneFor, type RatingKey } from "@/lib/soil/ratings";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { StatusBadge, StatusStepper } from "@/components/booking/status";
import { RatingPill } from "@/components/soil/rating-pill";
import { NotificationList } from "@/components/farmer/notification-list";
import { cn, formatDate, formatTime } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nav");
  return { title: t("home") };
}

export default async function FarmerHome() {
  const user = await requirePageUser(["FARMER"]);
  const [t, locale, ranges] = await Promise.all([getTranslations(), getLocale(), getSoilRanges()]);
  const { upcoming, latestReport, notifications, activeCount } = await getFarmerHome(user.id);

  const ratings = (latestReport?.ratings ?? {}) as Record<string, RatingKey>;
  const rated = PARAMETER_KEYS.filter((k) => ratings[k]).map((k) => ({ key: k, rating: ratings[k], tone: toneFor(k, ratings[k], ranges) }));
  const toneOrder = { low: 0, medium: 1, ok: 2 } as const;
  rated.sort((a, b) => toneOrder[a.tone] - toneOrder[b.tone]);
  const lowCount = rated.filter((r) => r.tone !== "ok").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink sm:text-2xl">{t("home.greeting", { name: user.name.split(" ")[0] })}</h1>
          <p className="mt-1 text-ink-2">{t("home.subtitle")}</p>
        </div>
        <Link href="/app/book" className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
          <CalendarPlus aria-hidden /> {t("home.bookNew")}
        </Link>
      </div>
      {activeCount >= 3 && <p className="rounded-[8px] border border-medium/30 bg-medium-bg px-4 py-3 text-sm text-ink">{t("home.activeLimit", { count: activeCount })}</p>}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Next booking */}
        <section aria-labelledby="next-booking">
          {upcoming ? (
            <Card className="h-full">
              <CardHeader>
                <CardTitle as="h2" id="next-booking">
                  {t("home.nextBooking")}
                </CardTitle>
                <StatusBadge status={upcoming.status} />
              </CardHeader>
              <CardBody className="flex flex-col gap-4">
                <div>
                  <p className="tnum text-lg font-bold text-ink">
                    {formatDate(upcoming.slot.date, locale, { weekday: "long", day: "numeric", month: "long" })}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-ink-2">
                    <Clock className="size-4" aria-hidden />
                    <span className="tnum">
                      {formatTime(upcoming.slot.startTime, locale)} – {formatTime(upcoming.slot.endTime, locale)}
                    </span>
                  </p>
                  <p className="mt-1 flex items-start gap-1.5 text-ink-2">
                    <MapPin className="mt-1 size-4 shrink-0" aria-hidden />
                    {upcoming.slot.lab.name}
                  </p>
                  <p className="mt-2 text-sm text-ink-2">
                    {upcoming.farm.label} · {locale === "hi" ? upcoming.testType.nameHi : upcoming.testType.name} · <span className="tnum whitespace-nowrap font-semibold text-ink">{upcoming.code}</span>
                  </p>
                </div>
                <StatusStepper status={upcoming.status} />
                <p className="text-sm text-ink-2">{t(`status.desc.${upcoming.status}`)}</p>
                <Link href={`/app/bookings?highlight=${upcoming.id}`} className={cn(buttonVariants({ variant: "secondary" }), "self-start")}>
                  {t("home.viewBooking")} <ArrowRight aria-hidden />
                </Link>
              </CardBody>
            </Card>
          ) : (
            <EmptyState icon={CalendarPlus} title={t("home.noUpcoming")} body={t("home.noUpcomingBody")} action={{ label: t("home.bookNew"), href: "/app/book" }} className="h-full" />
          )}
        </section>

        {/* Latest report */}
        <section aria-labelledby="latest-report">
          {latestReport ? (
            <Card className="h-full">
              <CardHeader>
                <div>
                  <CardTitle as="h2" id="latest-report">
                    {t("home.latestReport")}
                  </CardTitle>
                  <p className="text-sm text-ink-2">
                    {latestReport.booking.farm.label} · {t("reports.published", { date: formatDate(latestReport.publishedAt!, locale) })}
                  </p>
                </div>
              </CardHeader>
              <CardBody className="flex flex-col gap-4">
                <p className="text-sm font-semibold text-ink">
                  {t("home.summaryLow", { count: lowCount })} · {t("home.summaryOk", { count: rated.length - lowCount })}
                </p>
                <ul className="grid grid-cols-1 gap-x-4 gap-y-2 min-[420px]:grid-cols-2">
                  {rated.slice(0, 8).map((r) => (
                    <li key={r.key} className="flex items-center justify-between gap-2 border-b border-border pb-2">
                      <span className="truncate text-sm text-ink">{t(`params.${r.key}`)}</span>
                      <RatingPill rating={r.rating} tone={r.tone} size="sm" />
                    </li>
                  ))}
                </ul>
                <Link href={`/app/reports/${latestReport.id}`} className={cn(buttonVariants({ variant: "subtle" }), "self-start")}>
                  <FileText aria-hidden /> {t("home.openReport")}
                </Link>
              </CardBody>
            </Card>
          ) : (
            <EmptyState icon={FileText} title={t("home.noReport")} body={t("home.noReportBody")} className="h-full" />
          )}
        </section>
      </div>

      {/* Notifications */}
      <section aria-labelledby="updates">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="updates" className="text-lg font-bold text-ink">
            {t("home.notifications")}
          </h2>
          <Link href="/app/notifications" className="inline-flex min-h-12 items-center text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">
            {t("common.seeAll")}
          </Link>
        </div>
        {notifications.length ? (
          <NotificationList items={notifications.map((n) => ({ ...n, createdAt: n.createdAt.toISOString(), readAt: n.readAt?.toISOString() ?? null }))} />
        ) : (
          <p className="rounded-[10px] border border-dashed border-border-strong px-5 py-6 text-sm text-ink-2">{t("home.noNotifications")}</p>
        )}
      </section>
    </div>
  );
}
