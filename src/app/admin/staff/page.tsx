import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/states";
import { StaffManager } from "./staff-manager";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("staff") };
}

export default async function StaffPage() {
  const me = await requirePageUser(["ADMIN"]);
  const t = await getTranslations("admin.staff");
  const [staff, labs] = await Promise.all([
    prisma.user.findMany({ where: { role: { in: ["STAFF", "ADMIN"] } }, include: { staffLabs: true }, orderBy: [{ isActive: "desc" }, { name: "asc" }] }),
    prisma.lab.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <div>
      <PageHeader title={t("title")} description={t("description")} />
      <StaffManager
        meId={me.id}
        labs={labs}
        staff={staff.map((s) => ({ id: s.id, name: s.name, phone: s.phone, role: s.role, isActive: s.isActive, labId: s.staffLabs[0]?.labId ?? "" }))}
      />
    </div>
  );
}
