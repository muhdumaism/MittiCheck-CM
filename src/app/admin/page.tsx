import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowDownRight, ArrowUpRight, CalendarDays, Minus } from "lucide-react";
import { requirePageUser, getLabScope } from "@/lib/auth/session";
import { getDashboard } from "@/lib/queries/dashboard";
import { PageHeader } from "@/components/ui/states";
import { StatusBadge } from "@/components/booking/status";
import { BookingsPerDayChart, StatusBarChart } from "@/components/admin/dashboard-charts";
import { formatPhone } from "@/lib/phone";
import { cn, formatDate, formatTime } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("dashboard") };
}

export default async function Dashboard() {
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const scope = await getLabScope(user);
  const d = await getDashboard(scope);
  const k = d.kpis;

  const tiles = [
    { key: "today", value: k.today.curr, pct: k.today.pct, compare: t("admin.dashboard.vsLastWeekDay"), href: "/admin/checkin" },
    { key: "samplesPending", value: k.samplesPending.value, pct: k.samplesPending.pct, compare: t("admin.dashboard.vsInflow"), href: "/admin/bookings?status=SAMPLE_COLLECTED" },
    { key: "reportsPending", value: k.reportsPending.value, pct: k.reportsPending.pct, compare: t("admin.dashboard.vsInflow"), href: "/admin/results" },
    { key: "publishedMonth", value: k.publishedMonth.value, pct: k.publishedMonth.pct, compare: t("admin.dashboard.vsPublished"), href: "/admin/reports" },
    {
      key: "turnaround",
      value: k.turnaround.value === null ? "—" : k.turnaround.value.toFixed(1),
      pct: k.turnaround.curr !== null && k.turnaround.prev ? Math.round(((k.turnaround.curr - k.turnaround.prev) / k.turnaround.prev) * 100) : null,
      compare: t("admin.dashboard.vsTurnaround"),
      lowerIsBetter: true,
      href: "/admin/reports",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("admin.dashboard.title", { name: user.name.split(" ")[0] })} description={formatDate(new Date(), locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} />

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {tiles.map((tile) => {
          const up = (tile.pct ?? 0) > 0;
          const flat = !tile.pct;
          const good = tile.lowerIsBetter ? !up : up;
          const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
          return (
            <li key={tile.key} className={cn(tile.key === "turnaround" && "col-span-2 md:col-span-1")}>
              <Link href={tile.href} className="flex h-full flex-col gap-1 rounded-[10px] border border-border bg-surface p-4 transition-colors hover:border-border-strong">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-2">{t(`admin.dashboard.kpi.${tile.key}`)}</span>
                <span className="tnum text-2xl font-bold text-ink">{tile.value}</span>
                <span className={cn("inline-flex items-center gap-1 text-xs font-semibold", flat ? "text-ink-2" : good ? "text-ok" : "text-low")}>
                  <Icon className="size-3.5" aria-hidden />
                  {tile.pct === null ? t("admin.dashboard.new") : `${tile.pct > 0 ? "+" : ""}${tile.pct}%`}
                  <span className="font-normal text-ink-2">{tile.compare}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="per-day" className="min-w-0 rounded-[10px] border border-border bg-surface p-4">
          <h2 id="per-day" className="mb-3 text-sm font-semibold text-ink">
            {t("admin.dashboard.perDay")}
          </h2>
          <BookingsPerDayChart data={d.days.map((x) => ({ label: formatDate(x.date, locale, { day: "numeric", month: "short" }), count: x.count }))} />
        </section>
        <section aria-labelledby="by-status" className="min-w-0 rounded-[10px] border border-border bg-surface p-4">
          <h2 id="by-status" className="mb-3 text-sm font-semibold text-ink">
            {t("admin.dashboard.byStatus")}
          </h2>
          <StatusBarChart data={d.statusCounts.map((s) => ({ status: s.status, label: t(`status.${s.status}`), count: s.count }))} />
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-labelledby="deficiency" className="min-w-0 rounded-[10px] border border-border bg-surface p-4">
          <h2 id="deficiency" className="text-sm font-semibold text-ink">
            {t("admin.dashboard.deficiency")}
          </h2>
          <p className="mb-3 text-xs text-ink-2">{t("admin.dashboard.deficiencyHint")}</p>
          {d.deficiency.length === 0 ? (
            <p className="py-6 text-sm text-ink-2">{t("admin.dashboard.noReports")}</p>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="tnum w-full min-w-[460px] text-sm">
                <thead className="text-left text-xs uppercase text-ink-2">
                  <tr>
                    <th scope="col" className="py-2 pr-2">{t("admin.dashboard.district")}</th>
                    {d.nutrients.map((n) => (
                      <th key={n} scope="col" className="py-2 pr-2 text-right">
                        <abbr title={t(`params.${n}`)} className="no-underline">
                          {t(`params.short.${n}`)}
                        </abbr>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {d.deficiency.map((row) => (
                    <tr key={row.district}>
                      <th scope="row" className="py-2 pr-2 text-left font-semibold text-ink">
                        {row.district}
                        <span className="block text-xs font-normal text-ink-2">{t("admin.dashboard.reportsCount", { count: row.reports })}</span>
                      </th>
                      {d.nutrients.map((n) => {
                        const v = row.values[n];
                        return (
                          <td key={n} className="py-2 pr-2 text-right">
                            {v === null ? (
                              <span className="text-ink-3">—</span>
                            ) : (
                              <span className={cn("inline-block min-w-12 rounded px-1.5 py-0.5 font-semibold", v >= 50 ? "bg-low-bg text-low" : v >= 25 ? "bg-medium-bg text-medium" : "bg-ok-bg text-ok")}>{v}%</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="schedule" className="min-w-0 rounded-[10px] border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 id="schedule" className="text-sm font-semibold text-ink">
              {t("admin.dashboard.schedule")}
            </h2>
            <Link href="/admin/checkin" className="text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">
              {t("admin.nav.checkin")}
            </Link>
          </div>
          {d.schedule.length === 0 ? (
            <p className="flex items-center gap-2 px-4 py-8 text-sm text-ink-2">
              <CalendarDays className="size-4" aria-hidden /> {t("admin.dashboard.noSchedule")}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {d.schedule.map((s) => (
                <li key={s.id}>
                  <Link href={`/admin/bookings?open=${s.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-sunken">
                    <span className="tnum w-16 shrink-0 text-sm font-semibold text-ink">{formatTime(s.time, locale)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {s.farmer} <span className="tnum font-normal text-ink-2">· {s.code}</span>
                      </span>
                      <span className="tnum block truncate text-xs text-ink-2">
                        {formatPhone(s.phone)} · {locale === "hi" ? s.testHi : s.test}
                        {!scope && ` · ${s.lab}`}
                      </span>
                    </span>
                    <StatusBadge status={s.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
