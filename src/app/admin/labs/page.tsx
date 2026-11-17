import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/states";
import { LabsManager } from "./labs-manager";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("labs") };
}

export default async function LabsPage() {
  await requirePageUser(["ADMIN"]);
  const t = await getTranslations("admin.labs");
  const labs = await prisma.lab.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { staff: true, slots: true } } } });
  return (
    <div>
      <PageHeader title={t("title")} description={t("description")} />
      <LabsManager
        labs={labs.map((l) => ({ id: l.id, name: l.name, code: l.code, address: l.address, district: l.district, state: l.state, phone: l.phone, openTime: l.openTime, closeTime: l.closeTime, isActive: l.isActive, staff: l._count.staff, slots: l._count.slots }))}
      />
    </div>
  );
}
