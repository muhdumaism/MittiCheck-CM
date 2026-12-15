import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser, getLabScope } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { addDays, istDate, isValidDate, weekStart } from "@/lib/time";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { Building2 } from "lucide-react";
import { SlotsCalendar } from "./slots-calendar";
import { CatalogueButton } from "@/components/admin/catalogue-button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("slots") };
}

export default async function SlotsPage({ searchParams }: { searchParams: Promise<{ lab?: string; week?: string }> }) {
  const sp = await searchParams;
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const t = await getTranslations("admin.slots");
  const scope = await getLabScope(user);
  const labs = await prisma.lab.findMany({ where: scope ? { id: scope } : {}, orderBy: { name: "asc" }, select: { id: true, name: true, openTime: true, closeTime: true } });
  if (labs.length === 0) return <EmptyState icon={Building2} title={t("noLabs")} body={t("noLabsBody")} action={user.role === "ADMIN" ? <CatalogueButton variant="primary" /> : undefined} />;
  const labId = scope ?? (labs.some((l) => l.id === sp.lab) ? sp.lab! : labs[0].id);
  const week = weekStart(sp.week && isValidDate(sp.week) ? sp.week : istDate());
  const slots = await prisma.slot.findMany({
    where: { labId, date: { gte: week, lte: addDays(week, 6) } },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    include: { _count: { select: { bookings: true } } },
  });

  return (
    <div>
      <PageHeader title={t("title")} description={t("description")} />
      <SlotsCalendar
        labs={labs}
        labId={labId}
        canSwitchLab={!scope}
        week={week}
        today={istDate()}
        slots={slots.map((s) => ({ id: s.id, date: s.date, startTime: s.startTime, endTime: s.endTime, capacity: s.capacity, bookedCount: s.bookedCount, isBlocked: s.isBlocked, everBooked: s._count.bookings > 0, past: s.startsAt.getTime() < Date.now() }))}
      />
    </div>
  );
}
