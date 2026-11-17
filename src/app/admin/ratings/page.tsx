import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser } from "@/lib/auth/session";
import { getSoilRanges } from "@/lib/settings";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/states";
import { RangesEditor } from "./ranges-editor";
import { SETTING_KEYS } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("ratings") };
}

export default async function RatingsPage() {
  await requirePageUser(["ADMIN"]);
  const t = await getTranslations("admin.ratings");
  const [ranges, customised] = await Promise.all([getSoilRanges(), prisma.setting.findUnique({ where: { key: SETTING_KEYS.soilRanges } })]);
  return (
    <div className="max-w-4xl">
      <PageHeader title={t("title")} description={t("description")} />
      <p className="mb-4 rounded-[8px] border border-medium/30 bg-medium-bg px-4 py-3 text-sm text-ink">{t("verifyNote")}</p>
      <RangesEditor ranges={ranges} customised={!!customised} />
    </div>
  );
}
