import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/states";
import { TestTypesManager } from "./test-types-manager";
import { CatalogueButton } from "@/components/admin/catalogue-button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("testTypes") };
}

export default async function TestTypesPage() {
  await requirePageUser(["ADMIN"]);
  const t = await getTranslations("admin.testTypes");
  const tests = await prisma.testType.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { bookings: true } } } });
  return (
    <div>
      <PageHeader title={t("title")} description={t("description")} actions={<CatalogueButton variant={tests.length ? "secondary" : "primary"} />} />
      <TestTypesManager
        tests={tests.map((x) => ({ id: x.id, name: x.name, nameHi: x.nameHi, description: x.description, descriptionHi: x.descriptionHi, price: x.price, turnaroundDays: x.turnaroundDays, parameters: x.parameters as string[], isActive: x.isActive, bookings: x._count.bookings }))}
      />
    </div>
  );
}
