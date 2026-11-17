import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requirePageUser, getLabScope } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { farmerScopeWhere } from "@/lib/queries/scope";
import { ErrorBox, PageHeader } from "@/components/ui/states";
import { BehalfForm } from "./behalf-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.farmers");
  return { title: t("bookOnBehalf") };
}

export default async function BookOnBehalf({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const t = await getTranslations();
  const scope = await getLabScope(user);
  const exists = await prisma.user.findFirst({ where: { id, role: "FARMER" }, select: { id: true } });
  if (!exists) notFound();
  const farmer = await prisma.user.findFirst({ where: { AND: [{ id }, await farmerScopeWhere(scope)] }, include: { farms: { orderBy: { createdAt: "asc" } } } });
  if (!farmer) return <ErrorBox title={t("errors.forbidden")} body={t("admin.farmers.otherLab")} />;
  const [tests, labs] = await Promise.all([
    prisma.testType.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.lab.findMany({ where: { isActive: true, ...(scope ? { id: scope } : {}) }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="max-w-3xl">
      <PageHeader title={t("admin.farmers.bookFor", { name: farmer.name })} description={t("admin.farmers.bookForHint")} />
      <BehalfForm
        farmerId={farmer.id}
        village={farmer.village ?? ""}
        farms={farmer.farms.map((f) => ({ id: f.id, label: f.label, village: f.village }))}
        tests={tests.map((x) => ({ id: x.id, name: x.name, nameHi: x.nameHi, price: x.price }))}
        labs={labs.map((l) => ({ id: l.id, name: l.name, address: l.address, district: l.district, phone: l.phone }))}
      />
    </div>
  );
}
