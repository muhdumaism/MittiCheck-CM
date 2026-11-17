import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight, ExternalLink, FileText } from "lucide-react";
import { requirePageUser, getLabScope } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { isValidDate, istInstant, addDays } from "@/lib/time";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { Input, Select } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("reports") };
}

const PAGE = 25;

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ q?: string; lab?: string; from?: string; to?: string; page?: string; all?: string }> }) {
  const sp = await searchParams;
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const scope = await getLabScope(user);
  const labId = scope ?? sp.lab ?? "";
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const from = sp.from && isValidDate(sp.from) ? sp.from : "";
  const to = sp.to && isValidDate(sp.to) ? sp.to : "";
  const showAll = sp.all === "1";

  const where: Prisma.ReportWhereInput = {
    publishedAt: { not: null, ...(from ? { gte: istInstant(from, "00:00") } : {}), ...(to ? { lt: istInstant(addDays(to, 1), "00:00") } : {}) },
    ...(showAll ? {} : { isCurrent: true }),
    booking: { ...(labId ? { slot: { labId } } : {}) },
    ...(q ? { OR: [{ verifyCode: { contains: q.toUpperCase() } }, { booking: { code: { contains: q.toUpperCase() } } }, { booking: { farmer: { name: { contains: q } } } }] } : {}),
  };
  const [total, reports, labs] = await Promise.all([
    prisma.report.count({ where }),
    prisma.report.findMany({
      where,
      include: { booking: { include: { farmer: { select: { name: true } }, farm: { select: { label: true, village: true } }, slot: { select: { lab: { select: { code: true } } } } } }, verifiedBy: { select: { name: true } } },
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
    }),
    scope ? Promise.resolve([]) : prisma.lab.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (p: number) => new URLSearchParams({ ...(q ? { q } : {}), ...(sp.lab && !scope ? { lab: sp.lab } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}), ...(showAll ? { all: "1" } : {}), page: String(p) }).toString();

  return (
    <div>
      <PageHeader title={t("admin.reports.title")} description={t("admin.reports.description", { count: total })} />
      <form method="get" className="mb-4 grid grid-cols-2 gap-2 rounded-[10px] border border-border bg-surface p-3 md:grid-cols-6">
        <div className="col-span-2">
          <label htmlFor="rq" className="sr-only">
            {t("common.search")}
          </label>
          <Input id="rq" name="q" defaultValue={q} placeholder={t("admin.reports.searchPlaceholder")} className="h-10 text-sm" />
        </div>
        {labs.length > 0 && (
          <div>
            <label htmlFor="rlab" className="sr-only">
              {t("admin.bookings.lab")}
            </label>
            <Select id="rlab" name="lab" defaultValue={sp.lab ?? ""} className="h-10 text-sm">
              <option value="">{t("admin.bookings.anyLab")}</option>
              {labs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div>
          <label htmlFor="rfrom" className="sr-only">
            {t("admin.bookings.from")}
          </label>
          <Input id="rfrom" name="from" type="date" defaultValue={from} className="h-10 text-sm" title={t("admin.bookings.from")} />
        </div>
        <div>
          <label htmlFor="rto" className="sr-only">
            {t("admin.bookings.to")}
          </label>
          <Input id="rto" name="to" type="date" defaultValue={to} className="h-10 text-sm" title={t("admin.bookings.to")} />
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-2">
          <input type="checkbox" name="all" value="1" defaultChecked={showAll} className="size-4 accent-[var(--primary)]" />
          {t("admin.reports.includeOld")}
        </label>
        <button type="submit" className={buttonVariants({ size: "sm", className: "h-10" })}>
          {t("admin.reports.apply")}
        </button>
      </form>
      {reports.length === 0 ? (
        <EmptyState icon={FileText} title={t("admin.reports.empty")} body={t("admin.reports.emptyBody")} />
      ) : (
        <div className="relative min-w-0 overflow-x-auto rounded-[10px] border border-border bg-surface">
          <table className="w-full min-w-[760px] text-sm">
            <caption className="sr-only">{t("admin.reports.title")}</caption>
            <thead className="border-b border-border bg-sunken text-left text-xs font-semibold uppercase tracking-wide text-ink-2">
              <tr>
                <th scope="col" className="px-3 py-2.5">{t("verify.reportNo")}</th>
                <th scope="col" className="px-3 py-2.5">{t("admin.bookings.farmer")}</th>
                <th scope="col" className="px-3 py-2.5">{t("verify.issuedOn")}</th>
                <th scope="col" className="px-3 py-2.5">{t("pdf.verifiedBy")}</th>
                <th scope="col" className="px-3 py-2.5"><span className="sr-only">{t("common.actions")}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {reports.map((r) => (
                <tr key={r.id} className={cn(!r.isCurrent && "text-ink-2")}>
                  <td className="tnum px-3 py-2.5">
                    <Link href={`/admin/bookings?open=${r.bookingId}`} className="font-semibold text-ink underline-offset-4 hover:underline">
                      {r.booking.code}
                    </Link>
                    <span className="block text-xs text-ink-2">
                      {r.verifyCode} · v{r.version}
                      {!r.isCurrent && ` · ${t("admin.reports.superseded")}`}
                      {!scope && ` · ${r.booking.slot.lab.code}`}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="block text-ink">{r.booking.farmer.name}</span>
                    <span className="block text-xs text-ink-2">
                      {r.booking.farm.label}, {r.booking.farm.village}
                    </span>
                  </td>
                  <td className="tnum px-3 py-2.5 text-ink-2">{formatDate(r.publishedAt!, locale)}</td>
                  <td className="px-3 py-2.5 text-ink-2">{r.verifiedBy?.name ?? "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                    <a href={`/api/reports/${r.id}/pdf`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
                      <FileText aria-hidden /> PDF
                    </a>{" "}
                    <Link href={`/verify/${r.verifyCode}`} target="_blank" className={buttonVariants({ size: "sm", variant: "ghost" })}>
                      <ExternalLink aria-hidden /> {t("admin.reports.verifyPage")}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label={t("admin.bookings.pagination")} className="mt-4 flex items-center justify-end gap-2">
          <Link href={`?${qs(page - 1)}`} aria-disabled={page <= 1} className={cn(buttonVariants({ size: "icon-sm", variant: "secondary" }), page <= 1 && "pointer-events-none opacity-50")} aria-label={t("common.previous")}>
            <ChevronLeft aria-hidden />
          </Link>
          <span className="tnum text-sm text-ink-2">{t("common.page", { page, total: pages })}</span>
          <Link href={`?${qs(page + 1)}`} aria-disabled={page >= pages} className={cn(buttonVariants({ size: "icon-sm", variant: "secondary" }), page >= pages && "pointer-events-none opacity-50")} aria-label={t("common.next")}>
            <ChevronRight aria-hidden />
          </Link>
        </nav>
      )}
    </div>
  );
}
