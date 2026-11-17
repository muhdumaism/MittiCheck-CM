import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight, History } from "lucide-react";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { StatusBadge } from "@/components/booking/status";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatDateTime } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("audit") };
}

const PAGE = 40;

/** Status changes (StatusEvent) and admin actions (AuditLog), newest first. */
export default async function AuditPage({ searchParams }: { searchParams: Promise<{ type?: string; page?: string }> }) {
  const sp = await searchParams;
  await requirePageUser(["ADMIN"]);
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const type = sp.type === "status" || sp.type === "admin" ? sp.type : "all";
  const page = Math.max(1, Number(sp.page) || 1);
  const take = page * PAGE;

  const [events, logs, eventCount, logCount] = await Promise.all([
    type === "admin" ? Promise.resolve([]) : prisma.statusEvent.findMany({ include: { changedBy: { select: { name: true, role: true } }, booking: { select: { id: true, code: true } } }, orderBy: { createdAt: "desc" }, take }),
    type === "status" ? Promise.resolve([]) : prisma.auditLog.findMany({ include: { actor: { select: { name: true, role: true } } }, orderBy: { createdAt: "desc" }, take }),
    type === "admin" ? Promise.resolve(0) : prisma.statusEvent.count(),
    type === "status" ? Promise.resolve(0) : prisma.auditLog.count(),
  ]);

  const merged = [
    ...events.map((e) => ({ kind: "status" as const, id: e.id, at: e.createdAt, actor: e.changedBy?.name ?? "—", e })),
    ...logs.map((l) => ({ kind: "admin" as const, id: l.id, at: l.createdAt, actor: l.actor?.name ?? "—", l })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice((page - 1) * PAGE, page * PAGE);
  const total = eventCount + logCount;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (p: number, ty = type) => `/admin/audit?${new URLSearchParams({ ...(ty !== "all" ? { type: ty } : {}), page: String(p) }).toString()}`;

  return (
    <div>
      <PageHeader title={t("admin.audit.title")} description={t("admin.audit.description")} />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label={t("admin.audit.filter")}>
        {(["all", "status", "admin"] as const).map((ty) => (
          <Link key={ty} href={href(1, ty)} role="tab" aria-selected={type === ty} className={cn("inline-flex h-9 items-center rounded-full border px-3 text-sm font-semibold", type === ty ? "border-primary bg-primary-tint text-primary-ink" : "border-border bg-surface text-ink-2")}>
            {t(`admin.audit.types.${ty}`)}
          </Link>
        ))}
      </div>
      {merged.length === 0 ? (
        <EmptyState icon={History} title={t("admin.audit.empty")} />
      ) : (
        <ol className="divide-y divide-border overflow-hidden rounded-[10px] border border-border bg-surface">
          {merged.map((row) => (
            <li key={`${row.kind}-${row.id}`} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-4">
              <span className="tnum text-xs text-ink-2">{formatDateTime(row.at, locale)}</span>
              {row.kind === "status" ? (
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-ink">{row.actor}</span>
                  <span className="text-ink-2">{t("admin.audit.setStatus")}</span>
                  <Link href={`/admin/bookings?open=${row.e.booking.id}`} className="tnum font-semibold text-primary-ink underline-offset-4 hover:underline">
                    {row.e.booking.code}
                  </Link>
                  <StatusBadge status={row.e.status} />
                  {row.e.note && row.e.note !== "bulk" && <span className="text-ink-2">· {row.e.note}</span>}
                </span>
              ) : (
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-ink">{row.actor}</span>
                  <code className="rounded bg-sunken px-1.5 py-0.5 text-xs text-ink">{row.l.action}</code>
                  <span className="text-ink-2">
                    {row.l.entity}
                    {row.l.details ? ` · ${summarise(row.l.details)}` : ""}
                  </span>
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
      {pages > 1 && (
        <nav aria-label={t("admin.bookings.pagination")} className="mt-4 flex items-center justify-end gap-2">
          <Link href={href(page - 1)} aria-disabled={page <= 1} className={cn(buttonVariants({ size: "icon-sm", variant: "secondary" }), page <= 1 && "pointer-events-none opacity-50")} aria-label={t("common.previous")}>
            <ChevronLeft aria-hidden />
          </Link>
          <span className="tnum text-sm text-ink-2">{t("common.page", { page, total: pages })}</span>
          <Link href={href(page + 1)} aria-disabled={page >= pages} className={cn(buttonVariants({ size: "icon-sm", variant: "secondary" }), page >= pages && "pointer-events-none opacity-50")} aria-label={t("common.next")}>
            <ChevronRight aria-hidden />
          </Link>
        </nav>
      )}
    </div>
  );
}

function summarise(details: unknown): string {
  if (!details || typeof details !== "object") return "";
  return Object.entries(details as Record<string, unknown>)
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ")
    .slice(0, 160);
}
