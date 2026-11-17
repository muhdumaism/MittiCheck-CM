import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser, getLabScope, ForbiddenError } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { bookingRowInclude, buildBookingOrder, buildBookingWhere, parseBookingFilters } from "@/lib/queries/admin-bookings";
import { getBookingDetail, type BookingDetail } from "@/lib/queries/booking-detail";
import { PageHeader } from "@/components/ui/states";
import { BookingsTable } from "./bookings-table";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("bookings") };
}

export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const t = await getTranslations("admin.bookings");
  const scope = await getLabScope(user);
  const filters = parseBookingFilters(sp);
  const where = buildBookingWhere(filters, scope);

  const [total, rows, labs, tests, views] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({ where, include: bookingRowInclude, orderBy: buildBookingOrder(filters), skip: (filters.page - 1) * filters.size, take: filters.size }),
    user.role === "ADMIN" ? prisma.lab.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }) : Promise.resolve([]),
    prisma.testType.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, nameHi: true } }),
    prisma.savedView.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
  ]);

  const openId = typeof sp.open === "string" ? sp.open : undefined;
  let detail: BookingDetail | null = null;
  let detailError: "forbidden" | "notFound" | null = null;
  if (openId) {
    try {
      detail = await getBookingDetail(openId, user);
      if (!detail) detailError = "notFound";
    } catch (err) {
      if (err instanceof ForbiddenError) detailError = "forbidden";
      else throw err;
    }
  }

  return (
    <div>
      <PageHeader title={t("title")} description={t("description", { count: total })} />
      <BookingsTable
        filters={filters}
        total={total}
        labs={scope ? [] : labs}
        tests={tests}
        views={views.map((v) => ({ id: v.id, name: v.name, query: v.query }))}
        detail={detail}
        detailError={detailError}
        openId={openId}
        rows={rows.map((b) => ({
          id: b.id,
          code: b.code,
          status: b.status,
          paymentStatus: b.paymentStatus,
          farmer: b.farmer.name,
          phone: b.farmer.phone,
          village: b.farm.village,
          test: b.testType.name,
          testHi: b.testType.nameHi,
          lab: b.slot.lab.code,
          date: b.slot.date,
          time: b.slot.startTime,
        }))}
      />
    </div>
  );
}
