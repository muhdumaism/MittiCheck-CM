import { prisma } from "@/lib/db";
import { mergeRanges, type SoilRanges } from "@/lib/soil/ratings";

export const SETTING_KEYS = {
  soilRanges: "soilRanges",
  reportFooter: "reportFooter",
  smsTemplates: "smsTemplates",
} as const;

export async function getSetting<T>(key: string): Promise<T | null> {
  const row = await prisma.setting.findUnique({ where: { key } });
  return (row?.value as T | undefined) ?? null;
}

export async function setSetting(key: string, value: unknown) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const v = value as any;
  await prisma.setting.upsert({ where: { key }, create: { key, value: v }, update: { value: v } });
}

export async function getSoilRanges(): Promise<SoilRanges> {
  return mergeRanges(await getSetting(SETTING_KEYS.soilRanges));
}

/** Per-locale footer text override for reports; falls back to the message file. */
export async function getReportFooter(): Promise<Record<string, string>> {
  return (await getSetting<Record<string, string>>(SETTING_KEYS.reportFooter)) ?? {};
}

/** { [locale]: { [template]: text } } overrides for SMS templates. */
export async function getSmsTemplateOverrides(): Promise<Record<string, Record<string, string>>> {
  return (await getSetting<Record<string, Record<string, string>>>(SETTING_KEYS.smsTemplates)) ?? {};
}
