import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { FarmsManager } from "./farms-manager";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("farms");
  return { title: t("title") };
}

export default async function FarmsPage() {
  const user = await requirePageUser(["FARMER"]);
  const farms = await prisma.farm.findMany({ where: { farmerId: user.id }, include: { _count: { select: { bookings: true } } }, orderBy: { createdAt: "asc" } });
  return (
    <FarmsManager
      defaultVillage={user.village ?? ""}
      farms={farms.map((f) => ({
        id: f.id,
        label: f.label,
        surveyNumber: f.surveyNumber ?? "",
        village: f.village,
        areaAcres: f.areaAcres,
        irrigation: f.irrigation,
        lastCrop: f.lastCrop ?? "",
        bookings: f._count.bookings,
      }))}
    />
  );
}
