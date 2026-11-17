import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronRight, ScanLine } from "lucide-react";
import { requirePageUser, getLabScope, ForbiddenError } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getBookingDetail } from "@/lib/queries/booking-detail";
import { istDate } from "@/lib/time";
import { formatPhone } from "@/lib/phone";
import { EmptyState, ErrorBox, PageHeader } from "@/components/ui/states";
import { StatusBadge } from "@/components/booking/status";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { formatTime } from "@/lib/utils";
import { CollectForm } from "./collect-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("checkin") };
}

export default async function CheckinPage({ searchParams }: { searchParams: Promise<{ q?: string; booking?: string }> }) {
  const sp = await searchParams;
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const scope = await getLabScope(user);
  const q = (sp.q ?? "").trim();
  const digits = q.replace(/\D/g, "");
  const labWhere = scope ? { slot: { labId: scope } } : {};

  const [matches, today] = await Promise.all([
    q.length >= 2
      ? prisma.booking.findMany({
          where: { ...labWhere, OR: [{ code: { contains: q.toUpperCase() } }, ...(digits.length >= 4 ? [{ farmer: { phone: { contains: digits } } }] : [])] },
          include: { farmer: true, slot: { include: { lab: true } } },
          orderBy: { slot: { startsAt: "desc" } },
          take: 10,
        })
      : Promise.resolve([]),
    prisma.booking.findMany({
      where: { ...(scope ? { slot: { labId: scope, date: istDate() } } : { slot: { date: istDate() } }), status: "BOOKED" },
      include: { farmer: true, slot: { include: { lab: true } } },
      orderBy: { slot: { startsAt: "asc" } },
    }),
  ]);

  let detail = null;
  let forbidden = false;
  if (sp.booking) {
    try {
      detail = await getBookingDetail(sp.booking, user);
    } catch (err) {
      if (err instanceof ForbiddenError) forbidden = true;
      else throw err;
    }
  }

  const list = q ? matches : today;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
      <div className="min-w-0">
        <PageHeader title={t("admin.checkin.title")} description={t("admin.checkin.description")} />
        <form method="get" className="mb-5 flex gap-2" role="search">
          <label htmlFor="checkin-q" className="sr-only">
            {t("admin.checkin.searchLabel")}
          </label>
          <Input id="checkin-q" name="q" defaultValue={q} autoFocus placeholder={t("admin.checkin.searchPlaceholder")} className="text-base" autoComplete="off" />
          <button type="submit" className={buttonVariants({})}>
            {t("common.search")}
          </button>
        </form>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-2">{q ? t("admin.checkin.results", { count: list.length }) : t("admin.checkin.todayArrivals", { count: list.length })}</h2>
        {list.length === 0 ? (
          <EmptyState icon={ScanLine} title={q ? t("admin.checkin.noMatch") : t("admin.checkin.noArrivals")} body={q ? t("admin.checkin.noMatchBody") : t("admin.checkin.noArrivalsBody")} />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-[10px] border border-border bg-surface">
            {list.map((b) => (
              <li key={b.id}>
                <Link href={`/admin/checkin?${q ? `q=${encodeURIComponent(q)}&` : ""}booking=${b.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-sunken" aria-current={sp.booking === b.id ? "true" : undefined}>
                  <span className="min-w-0 flex-1">
                    <span className="tnum block font-semibold text-ink">
                      {b.code} · {formatTime(b.slot.startTime, locale)}
                    </span>
                    <span className="tnum block text-sm text-ink-2">
                      {b.farmer.name} · {formatPhone(b.farmer.phone)}
                    </span>
                  </span>
                  <StatusBadge status={b.status} />
                  <ChevronRight className="size-4 text-ink-3" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <aside className="min-w-0">
        {forbidden ? (
          <ErrorBox title={t("errors.forbidden")} body={t("admin.bookings.otherLab")} />
        ) : detail ? (
          <div className="rounded-[10px] border border-border bg-surface p-4 sm:p-5 xl:sticky xl:top-24">
            <p className="tnum text-xl font-bold text-ink">{detail.code}</p>
            <p className="text-ink-2">
              {detail.farmer.name} · {detail.farm.label}, {detail.farm.village}
            </p>
            <p className="mb-4 text-ink-2">{locale === "hi" ? detail.test.nameHi : detail.test.name}</p>
            {detail.status === "BOOKED" ? (
              <CollectForm bookingId={detail.id} />
            ) : (
              <div className="flex flex-col items-start gap-3">
                <StatusBadge status={detail.status} />
                {detail.sample && (
                  <Link href={`/admin/samples/${detail.sample.id}/label`} className={buttonVariants({ variant: "secondary" })}>
                    {t("admin.checkin.printLabel")} · {detail.sample.sampleCode}
                  </Link>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="rounded-[10px] border border-dashed border-border-strong px-5 py-8 text-ink-2">{t("admin.checkin.pick")}</p>
        )}
      </aside>
    </div>
  );
}
