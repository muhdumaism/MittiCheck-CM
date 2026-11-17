import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { bookingListInclude } from "@/lib/queries/farmer";
import { canFarmerChange } from "@/lib/booking/rules";
import { PageHeader } from "@/components/ui/states";
import { BookingsTabs, type FarmerBooking } from "./bookings-tabs";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("bookings");
  return { title: t("title") };
}

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ highlight?: string; tab?: string }> }) {
  const sp = await searchParams;
  const user = await requirePageUser(["FARMER"]);
  const t = await getTranslations("bookings");
  const [bookings, labs] = await Promise.all([
    prisma.booking.findMany({ where: { farmerId: user.id }, include: bookingListInclude, orderBy: { slot: { startsAt: "desc" } } }),
    prisma.lab.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);
  const now = new Date();

  const items: FarmerBooking[] = bookings.map((b) => ({
    id: b.id,
    code: b.code,
    status: b.status,
    paymentStatus: b.paymentStatus,
    plannedCrop: b.plannedCrop,
    farmLabel: b.farm.label,
    testName: b.testType.name,
    testNameHi: b.testType.nameHi,
    lab: { id: b.slot.lab.id, name: b.slot.lab.name, phone: b.slot.lab.phone, address: b.slot.lab.address, district: b.slot.lab.district },
    slot: { id: b.slot.id, date: b.slot.date, startTime: b.slot.startTime, endTime: b.slot.endTime, startsAt: b.slot.startsAt.toISOString() },
    canChange: canFarmerChange(b.status, b.slot.startsAt, now),
    reportId: b.reports[0]?.id ?? null,
    events: b.events.map((e) => ({ id: e.id, status: e.status, note: e.note, createdAt: e.createdAt.toISOString() })),
  }));

  // Upcoming tests soonest first; everything else most recent first.
  items.sort((a, b) => (a.status === "BOOKED" && b.status === "BOOKED" ? a.slot.startsAt.localeCompare(b.slot.startsAt) : 0));

  return (
    <div>
      <PageHeader title={t("title")} description={t("cutoffNote")} />
      <BookingsTabs items={items} highlight={sp.highlight} initialTab={sp.tab} labs={labs.map((l) => ({ id: l.id, name: l.name, address: l.address, district: l.district, phone: l.phone }))} />
    </div>
  );
}
