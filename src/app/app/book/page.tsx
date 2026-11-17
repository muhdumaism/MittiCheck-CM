import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { ACTIVE_STATUSES, MAX_ACTIVE_BOOKINGS } from "@/lib/booking/rules";
import { EmptyState } from "@/components/ui/states";
import { ClipboardList } from "lucide-react";
import { BookingWizard } from "./wizard";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("book");
  return { title: t("title") };
}

export default async function BookPage() {
  const user = await requirePageUser(["FARMER"]);
  const t = await getTranslations();
  const [farms, tests, labs, active] = await Promise.all([
    prisma.farm.findMany({ where: { farmerId: user.id }, orderBy: { createdAt: "asc" } }),
    prisma.testType.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.lab.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.booking.count({ where: { farmerId: user.id, status: { in: ACTIVE_STATUSES } } }),
  ]);

  if (active >= MAX_ACTIVE_BOOKINGS) {
    return (
      <div className="flex flex-col gap-5">
        <h1 className="text-xl font-bold text-ink sm:text-2xl">{t("book.title")}</h1>
        <EmptyState icon={ClipboardList} title={t("errors.booking.TOO_MANY_ACTIVE")} body={t("bookings.cutoffNote")} action={{ label: t("bookings.title"), href: "/app/bookings" }} />
      </div>
    );
  }

  // Suggest the lab in the farmer's own district first.
  const sortedLabs = [...labs].sort((a, b) => Number(b.district === user.district) - Number(a.district === user.district));

  return (
    <BookingWizard
      userId={user.id}
      defaultVillage={user.village ?? ""}
      farms={farms.map((f) => ({ id: f.id, label: f.label, village: f.village, areaAcres: f.areaAcres, surveyNumber: f.surveyNumber, irrigation: f.irrigation, lastCrop: f.lastCrop }))}
      tests={tests.map((tt) => ({ id: tt.id, name: tt.name, nameHi: tt.nameHi, description: tt.description, descriptionHi: tt.descriptionHi, price: tt.price, turnaroundDays: tt.turnaroundDays, parameters: tt.parameters as string[] }))}
      labs={sortedLabs.map((l) => ({ id: l.id, name: l.name, address: l.address, district: l.district, phone: l.phone }))}
    />
  );
}
