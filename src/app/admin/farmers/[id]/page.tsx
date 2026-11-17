import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CalendarPlus, FileText, Phone } from "lucide-react";
import { requirePageUser, getLabScope } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { farmerScopeWhere } from "@/lib/queries/scope";
import { getSoilRanges } from "@/lib/settings";
import { PARAMETER_KEYS, toneFor, type SoilRatings } from "@/lib/soil/ratings";
import { formatPhone } from "@/lib/phone";
import { ErrorBox, PageHeader } from "@/components/ui/states";
import { StatusBadge } from "@/components/booking/status";
import { TonePill } from "@/components/soil/rating-pill";
import { TrendChartLazy as TrendChart } from "@/components/soil/trend-chart-lazy";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, formatTime } from "@/lib/utils";
import { AddFarmForFarmer } from "./add-farm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("farmers") };
}

export default async function FarmerProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const [t, locale, ranges] = await Promise.all([getTranslations(), getLocale(), getSoilRanges()]);
  const scope = await getLabScope(user);
  const exists = await prisma.user.findFirst({ where: { id, role: "FARMER" }, select: { id: true } });
  if (!exists) notFound();
  const farmer = await prisma.user.findFirst({
    where: { AND: [{ id }, await farmerScopeWhere(scope)] },
    include: {
      farms: { include: { _count: { select: { bookings: true } } }, orderBy: { createdAt: "asc" } },
      bookings: {
        where: scope ? { slot: { labId: scope } } : {},
        include: { slot: { include: { lab: true } }, testType: true, farm: true, reports: { where: { publishedAt: { not: null } }, orderBy: { version: "desc" } } },
        orderBy: { slot: { startsAt: "desc" } },
      },
    },
  });
  if (!farmer) return <ErrorBox title={t("errors.forbidden")} body={t("admin.farmers.otherLab")} />;

  const reports = farmer.bookings.flatMap((b) => b.reports.filter((r) => r.isCurrent).map((r) => ({ ...r, booking: b }))).sort((a, b) => a.publishedAt!.getTime() - b.publishedAt!.getTime());
  const byFarm = new Map<string, typeof reports>();
  for (const r of reports) byFarm.set(r.booking.farmId, [...(byFarm.get(r.booking.farmId) ?? []), r]);
  const trendFarm = [...byFarm.entries()].find(([, rs]) => rs.length > 1);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={farmer.name || t("admin.farmers.unnamed")}
        description={`${[farmer.village, farmer.district, farmer.state].filter(Boolean).join(", ")} · ${t("profile.memberSince", { date: formatDate(farmer.createdAt, locale) })}`}
        actions={
          <>
            <a href={`tel:+91${farmer.phone}`} className={buttonVariants({ variant: "secondary" })}>
              <Phone aria-hidden /> <span className="tnum">{formatPhone(farmer.phone)}</span>
            </a>
            <Link href={`/admin/farmers/${farmer.id}/book`} className={buttonVariants({})}>
              <CalendarPlus aria-hidden /> {t("admin.farmers.bookOnBehalf")}
            </Link>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section aria-labelledby="farms-h" className="min-w-0 rounded-[10px] border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 id="farms-h" className="text-sm font-semibold text-ink">
              {t("nav.farms")} ({farmer.farms.length})
            </h2>
            <AddFarmForFarmer farmerId={farmer.id} defaultVillage={farmer.village ?? ""} />
          </div>
          {farmer.farms.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-2">{t("farms.empty")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {farmer.farms.map((f) => (
                <li key={f.id} className="px-4 py-3">
                  <p className="font-semibold text-ink">{f.label}</p>
                  <p className="tnum text-xs text-ink-2">
                    {f.village} · {f.surveyNumber ?? "—"} · {t("common.acres", { value: f.areaAcres })} · {t(`irrigation.${f.irrigation}`)} · {t("farms.bookings", { count: f._count.bookings })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="bookings-h" className="min-w-0 rounded-[10px] border border-border bg-surface">
          <h2 id="bookings-h" className="border-b border-border px-4 py-3 text-sm font-semibold text-ink">
            {t("admin.nav.bookings")} ({farmer.bookings.length})
          </h2>
          {farmer.bookings.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-2">{t("admin.farmers.noBookings")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {farmer.bookings.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings?open=${b.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-sunken">
                    <span className="min-w-0 flex-1">
                      <span className="tnum block font-semibold text-ink">
                        {b.code} · {formatDate(b.slot.date, locale, { day: "numeric", month: "short", year: "numeric" })}, {formatTime(b.slot.startTime, locale)}
                      </span>
                      <span className="block truncate text-xs text-ink-2">
                        {b.farm.label} · {locale === "hi" ? b.testType.nameHi : b.testType.name} · {b.slot.lab.code}
                      </span>
                    </span>
                    <StatusBadge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="reports-h" className="rounded-[10px] border border-border bg-surface">
        <h2 id="reports-h" className="border-b border-border px-4 py-3 text-sm font-semibold text-ink">
          {t("admin.farmers.reportHistory")} ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="px-4 py-6 text-sm text-ink-2">{t("reports.empty")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {[...reports].reverse().map((r) => {
              const ratings = r.ratings as SoilRatings;
              const counts = { low: 0, medium: 0, ok: 0 };
              for (const k of PARAMETER_KEYS) if (ratings[k]) counts[toneFor(k, ratings[k]!, ranges)]++;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">
                      {r.booking.farm.label} · {formatDate(r.publishedAt!, locale)}
                    </span>
                    <span className="tnum block text-xs text-ink-2">
                      {r.booking.code} · v{r.version} · {r.verifyCode}
                    </span>
                  </span>
                  <span className="flex gap-1.5">
                    {counts.low > 0 && <TonePill tone="low">{counts.low}</TonePill>}
                    {counts.medium > 0 && <TonePill tone="medium">{counts.medium}</TonePill>}
                    {counts.ok > 0 && <TonePill tone="ok">{counts.ok}</TonePill>}
                  </span>
                  <a href={`/api/reports/${r.id}/pdf`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
                    <FileText aria-hidden /> PDF
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {trendFarm && (
        <section aria-labelledby="trend-h" className="rounded-[10px] border border-border bg-surface p-4">
          <h2 id="trend-h" className="mb-3 text-sm font-semibold text-ink">
            {t("reports.trend")} · {trendFarm[1][0].booking.farm.label}
          </h2>
          <TrendChart ranges={ranges} params={PARAMETER_KEYS.filter((k) => k !== "ec")} points={trendFarm[1].map((r) => ({ label: formatDate(r.publishedAt!, locale, { month: "short", year: "numeric" }), values: r.values as Record<string, number> }))} />
        </section>
      )}
    </div>
  );
}
