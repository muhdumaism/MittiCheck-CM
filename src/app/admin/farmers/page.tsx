import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";
import { requirePageUser, getLabScope } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { farmerScopeWhere } from "@/lib/queries/scope";
import { getLanguageNames } from "@/i18n/language-names";
import { formatPhone } from "@/lib/phone";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatDate } from "@/lib/utils";
import { NewFarmerButton } from "./new-farmer";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("farmers") };
}

const PAGE = 25;

export default async function FarmersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const [t, locale, names] = await Promise.all([getTranslations(), getLocale(), getLanguageNames()]);
  const scope = await getLabScope(user);
  const q = (sp.q ?? "").trim();
  const digits = q.replace(/\D/g, "");
  const page = Math.max(1, Number(sp.page) || 1);
  const where = {
    AND: [await farmerScopeWhere(scope), ...(q ? [{ OR: [{ name: { contains: q } }, { village: { contains: q } }, ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : [])] }] : [])],
  };
  const [total, farmers] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      include: { _count: { select: { farms: true, bookings: true } }, bookings: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } } },
      orderBy: { name: "asc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const link = (p: number) => `/admin/farmers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) }).toString()}`;

  return (
    <div>
      <PageHeader title={t("admin.farmers.title")} description={t("admin.farmers.description", { count: total })} actions={<NewFarmerButton languageNames={names} />} />
      <form method="get" role="search" className="mb-4 flex max-w-xl gap-2">
        <label htmlFor="farmer-q" className="sr-only">
          {t("common.search")}
        </label>
        <Input id="farmer-q" name="q" defaultValue={q} placeholder={t("admin.farmers.searchPlaceholder")} className="h-10 text-sm" />
        <button type="submit" className={buttonVariants({ size: "sm", className: "h-10" })}>
          {t("common.search")}
        </button>
      </form>
      {farmers.length === 0 ? (
        <EmptyState icon={Users} title={t("admin.farmers.empty")} body={t("admin.farmers.emptyBody")} />
      ) : (
        <div className="relative min-w-0 overflow-x-auto rounded-[10px] border border-border bg-surface">
          <table className="w-full min-w-[680px] text-sm">
            <caption className="sr-only">{t("admin.farmers.title")}</caption>
            <thead className="border-b border-border bg-sunken text-left text-xs font-semibold uppercase tracking-wide text-ink-2">
              <tr>
                <th scope="col" className="px-3 py-2.5">{t("admin.farmers.name")}</th>
                <th scope="col" className="px-3 py-2.5">{t("profile.phone")}</th>
                <th scope="col" className="px-3 py-2.5">{t("profile.village")}</th>
                <th scope="col" className="px-3 py-2.5 text-right">{t("nav.farms")}</th>
                <th scope="col" className="px-3 py-2.5 text-right">{t("admin.nav.bookings")}</th>
                <th scope="col" className="px-3 py-2.5">{t("admin.farmers.lastBooking")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {farmers.map((f) => (
                <tr key={f.id} className="hover:bg-sunken/60">
                  <td className="px-3 py-2.5">
                    <Link href={`/admin/farmers/${f.id}`} className="font-semibold text-ink underline-offset-4 hover:underline">
                      {f.name || t("admin.farmers.unnamed")}
                    </Link>
                  </td>
                  <td className="tnum px-3 py-2.5 text-ink-2">{formatPhone(f.phone)}</td>
                  <td className="px-3 py-2.5 text-ink-2">{[f.village, f.district].filter(Boolean).join(", ")}</td>
                  <td className="tnum px-3 py-2.5 text-right text-ink">{f._count.farms}</td>
                  <td className="tnum px-3 py-2.5 text-right text-ink">{f._count.bookings}</td>
                  <td className="tnum px-3 py-2.5 text-ink-2">{f.bookings[0] ? formatDate(f.bookings[0].createdAt, locale) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label={t("admin.bookings.pagination")} className="mt-4 flex items-center justify-end gap-2">
          <Link href={link(page - 1)} aria-disabled={page <= 1} className={cn(buttonVariants({ size: "icon-sm", variant: "secondary" }), page <= 1 && "pointer-events-none opacity-50")} aria-label={t("common.previous")}>
            <ChevronLeft aria-hidden />
          </Link>
          <span className="tnum text-sm text-ink-2">{t("common.page", { page, total: pages })}</span>
          <Link href={link(page + 1)} aria-disabled={page >= pages} className={cn(buttonVariants({ size: "icon-sm", variant: "secondary" }), page >= pages && "pointer-events-none opacity-50")} aria-label={t("common.next")}>
            <ChevronRight aria-hidden />
          </Link>
        </nav>
      )}
    </div>
  );
}
