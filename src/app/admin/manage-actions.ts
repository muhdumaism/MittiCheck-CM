"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, assertLabAccess } from "@/lib/auth/session";
import { runAction, UserFacingError, type ActionResult } from "@/lib/action";
import { labSchema, staffSchema, testTypeSchema } from "@/lib/validation/schemas";
import { audit } from "@/lib/audit";
import { setSetting, SETTING_KEYS } from "@/lib/settings";
import { DEFAULT_SOIL_RANGES, PARAMETER_KEYS } from "@/config/soil-ranges";
import { mergeRanges } from "@/lib/soil/ratings";
import { LOCALES } from "@/i18n/locales";
import { SMS_TEMPLATE_KEYS } from "@/config/sms";
import { getTranslator } from "@/i18n/translator";
import { sendSmsSafe } from "@/lib/sms";
import { appUrl } from "@/lib/qr";
import { addCatalogue, type CatalogueResult } from "@/lib/catalogue";

// ---------- Labs (admin) ----------

/** Admin: add the ready-made labs, test types and 4 weeks of slots. Never deletes or changes existing data. */
export async function addCatalogueAction(): Promise<ActionResult<CatalogueResult>> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    const result = await addCatalogue(prisma);
    await audit(user.id, "catalogue.add", "Lab", "catalogue", { ...result });
    revalidatePath("/admin", "layout");
    revalidatePath("/");
    return result;
  });
}

export async function saveLabAction(input: z.input<typeof labSchema>, id?: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    const data = labSchema.parse(input);
    const clash = await prisma.lab.findFirst({ where: { code: data.code, ...(id ? { NOT: { id } } : {}) } });
    if (clash) throw new UserFacingError("codeTaken");
    const lab = id ? await prisma.lab.update({ where: { id }, data }) : await prisma.lab.create({ data });
    await audit(user.id, id ? "lab.update" : "lab.create", "Lab", lab.id, { name: lab.name, isActive: lab.isActive });
    revalidatePath("/admin", "layout");
    return { id: lab.id };
  });
}

/** Staff may edit the details of their own lab that appear on the PDF (Settings page). */
export async function saveLabDetailsAction(labId: string, input: { name: string; address: string; phone: string; openTime: string; closeTime: string }): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    assertLabAccess(user, labId);
    const lab = await prisma.lab.findUniqueOrThrow({ where: { id: labId } });
    const data = labSchema.parse({ ...lab, ...input });
    await prisma.lab.update({ where: { id: labId }, data: { name: data.name, address: data.address, phone: data.phone, openTime: data.openTime, closeTime: data.closeTime } });
    await audit(user.id, "lab.details", "Lab", labId, input);
    revalidatePath("/admin", "layout");
    return undefined;
  });
}

// ---------- Staff (admin) ----------

export async function inviteStaffAction(input: z.input<typeof staffSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    const data = staffSchema.parse(input);
    const existing = await prisma.user.findUnique({ where: { phone: data.phone } });
    if (existing && existing.role === "FARMER") {
      const bookings = await prisma.booking.count({ where: { farmerId: existing.id } });
      if (bookings > 0) throw new UserFacingError("phoneTaken");
    }
    if (existing && existing.role !== "FARMER") throw new UserFacingError("phoneTaken");
    const staff = existing
      ? await prisma.user.update({ where: { id: existing.id }, data: { name: data.name, role: data.role, isActive: true } })
      : await prisma.user.create({ data: { name: data.name, phone: data.phone, role: data.role } });
    await prisma.staffLab.deleteMany({ where: { userId: staff.id } });
    await prisma.staffLab.create({ data: { userId: staff.id, labId: data.labId } });
    await audit(user.id, "staff.invite", "User", staff.id, { phone: data.phone, role: data.role, labId: data.labId });
    // Invitation SMS: they log in with the same phone number + OTP.
    const lab = await prisma.lab.findUniqueOrThrow({ where: { id: data.labId } });
    const { t } = await getTranslator(staff.language);
    await sendSmsSafe({ to: staff.phone, body: t("sms.staff_invite", { lab: lab.name, link: appUrl("/login") }), template: "staff_invite", vars: { lab: lab.name } });
    revalidatePath("/admin/staff");
    return { id: staff.id };
  });
}

export async function assignStaffLabAction(userId: string, labId: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    const target = await prisma.user.findFirst({ where: { id: userId, role: { in: ["STAFF", "ADMIN"] } } });
    const lab = await prisma.lab.findUnique({ where: { id: labId } });
    if (!target || !lab) throw new UserFacingError("unexpected");
    await prisma.$transaction([prisma.staffLab.deleteMany({ where: { userId } }), prisma.staffLab.create({ data: { userId, labId } })]);
    await audit(user.id, "staff.assignLab", "User", userId, { labId });
    revalidatePath("/admin/staff");
    return undefined;
  });
}

export async function setStaffActiveAction(userId: string, active: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    if (userId === user.id) throw new UserFacingError("forbidden");
    const target = await prisma.user.findFirst({ where: { id: userId, role: { in: ["STAFF", "ADMIN"] } } });
    if (!target) throw new UserFacingError("unexpected");
    await prisma.user.update({ where: { id: userId }, data: { isActive: active } });
    await audit(user.id, active ? "staff.activate" : "staff.deactivate", "User", userId, { name: target.name });
    revalidatePath("/admin/staff");
    return undefined;
  });
}

// ---------- Test types (admin) ----------

export async function saveTestTypeAction(input: z.input<typeof testTypeSchema>, id?: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    const data = testTypeSchema.parse(input);
    const payload = { ...data, descriptionHi: data.descriptionHi || "", parameters: PARAMETER_KEYS.filter((k) => data.parameters.includes(k)) };
    const tt = id
      ? await prisma.testType.update({ where: { id }, data: payload })
      : await prisma.testType.create({ data: { ...payload, sortOrder: (await prisma.testType.count()) + 1 } });
    await audit(user.id, id ? "testType.update" : "testType.create", "TestType", tt.id, { name: tt.name, price: tt.price, isActive: tt.isActive });
    revalidatePath("/admin/test-types");
    return { id: tt.id };
  });
}

// ---------- Rating ranges (admin) ----------

const rangesSchema = z.record(
  z.string(),
  z.object({
    normal: z.string().max(40),
    maxes: z.array(z.number().finite()),
  }),
);

/** Saves band thresholds. Each parameter's thresholds must be strictly increasing. */
export async function saveRangesAction(input: Record<string, { normal: string; maxes: number[] }>): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    const data = rangesSchema.parse(input);
    const override: Record<string, unknown> = {};
    for (const key of PARAMETER_KEYS) {
      const def = DEFAULT_SOIL_RANGES[key];
      const v = data[key];
      if (!v) continue;
      if (v.maxes.length !== def.bands.length - 1) throw new UserFacingError("validation");
      for (let i = 1; i < v.maxes.length; i++) if (!(v.maxes[i] > v.maxes[i - 1])) throw new UserFacingError("rangesOrder", { param: key });
      override[key] = { normal: v.normal, bands: [...v.maxes.map((max) => ({ max })), {}] };
    }
    const merged = mergeRanges(override);
    await setSetting(SETTING_KEYS.soilRanges, merged);
    await audit(user.id, "ranges.update", "Setting", SETTING_KEYS.soilRanges, { params: Object.keys(override) });
    revalidatePath("/", "layout");
    return undefined;
  });
}

export async function resetRangesAction(): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    await prisma.setting.deleteMany({ where: { key: SETTING_KEYS.soilRanges } });
    await audit(user.id, "ranges.reset", "Setting", SETTING_KEYS.soilRanges);
    revalidatePath("/", "layout");
    return undefined;
  });
}

// ---------- Settings (admin) ----------

const perLocale = z.record(z.string(), z.string().max(600));

export async function saveFooterAction(input: Record<string, string>): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    const data = perLocale.parse(input);
    const clean = Object.fromEntries(Object.entries(data).filter(([l, v]) => LOCALES.includes(l) && v.trim()).map(([l, v]) => [l, v.trim()]));
    await setSetting(SETTING_KEYS.reportFooter, clean);
    await audit(user.id, "settings.footer", "Setting", SETTING_KEYS.reportFooter, { locales: Object.keys(clean) });
    revalidatePath("/admin/settings");
    return undefined;
  });
}

export async function saveSmsTemplatesAction(input: Record<string, Record<string, string>>): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    const data = z.record(z.string(), z.record(z.string(), z.string().max(320))).parse(input);
    const clean: Record<string, Record<string, string>> = {};
    for (const [locale, templates] of Object.entries(data)) {
      if (!LOCALES.includes(locale)) continue;
      for (const [k, v] of Object.entries(templates)) {
        if (!(SMS_TEMPLATE_KEYS as readonly string[]).includes(k) || !v.trim()) continue;
        clean[locale] = { ...(clean[locale] ?? {}), [k]: v.trim() };
      }
    }
    await setSetting(SETTING_KEYS.smsTemplates, clean);
    await audit(user.id, "settings.sms", "Setting", SETTING_KEYS.smsTemplates, { locales: Object.keys(clean) });
    revalidatePath("/admin/settings");
    return undefined;
  });
}
