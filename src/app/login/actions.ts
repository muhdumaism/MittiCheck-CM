"use server";

import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { issueOtp, verifyOtp } from "@/lib/auth/otp";
import { createSession, destroySession, getCurrentUser } from "@/lib/auth/session";
import { revealOtpInUi, sendSmsSafe } from "@/lib/sms";
import { getTranslator } from "@/i18n/translator";
import { LOCALE_COOKIE, isLocale, resolveLocale } from "@/i18n/locales";
import { otpSchema, phoneSchema, profileSchema, type ProfileInput } from "@/lib/validation/schemas";
import { fail, ok, toFailure, type ActionResult } from "@/lib/action";

export async function requestOtpAction(rawPhone: string): Promise<ActionResult<{ phone: string; devCode?: string; cooldown: number }>> {
  const parsed = phoneSchema.safeParse(rawPhone);
  if (!parsed.success) return fail("fields.phone");
  const phone = parsed.data;

  const existing = await prisma.user.findUnique({ where: { phone }, select: { isActive: true, language: true } });
  if (existing && !existing.isActive) return fail("accountDisabled");

  const res = await issueOtp(phone);
  if (!res.ok) return fail("otpCooldown", { seconds: res.retryInSec });

  const store = await cookies();
  const locale = existing?.language ?? resolveLocale(store.get(LOCALE_COOKIE)?.value);
  const { t } = await getTranslator(locale);
  await sendSmsSafe({ to: phone, body: t("sms.otp", { code: res.code }), template: "otp", vars: { code: res.code } });

  return ok({ phone, cooldown: 30, devCode: revealOtpInUi() ? res.code : undefined });
}

export async function verifyOtpAction(rawPhone: string, code: string): Promise<ActionResult<{ needsProfile: boolean; home: string }>> {
  const phone = phoneSchema.safeParse(rawPhone);
  const otp = otpSchema.safeParse(code);
  if (!phone.success) return fail("fields.phone");
  if (!otp.success) return fail("fields.otp");

  const res = await verifyOtp(phone.data, otp.data);
  if (!res.ok) {
    if (res.reason === "INVALID") return fail("otpInvalid", { attempts: res.attemptsLeft ?? 0 });
    if (res.reason === "TOO_MANY_ATTEMPTS") return fail("otpTooMany");
    return fail("otpExpired");
  }

  const store = await cookies();
  const cookieLocale = store.get(LOCALE_COOKIE)?.value;
  let user = await prisma.user.findUnique({ where: { phone: phone.data } });
  if (user && !user.isActive) return fail("accountDisabled");
  if (!user) {
    user = await prisma.user.create({ data: { phone: phone.data, role: "FARMER", language: resolveLocale(cookieLocale) } });
  }
  await createSession(user);
  const needsProfile = user.role === "FARMER" && !user.name;
  return ok({ needsProfile, home: user.role === "FARMER" ? "/app" : "/admin" });
}

export async function completeProfileAction(input: ProfileInput): Promise<ActionResult<{ home: string }>> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("unauthenticated");
    const data = profileSchema.parse(input);
    const language = isLocale(data.language) ? data.language : user.language;
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: data.name, village: data.village, district: data.district, state: data.state || null, language },
    });
    await createSession(updated);
    return ok({ home: updated.role === "FARMER" ? "/app" : "/admin" });
  } catch (err) {
    return toFailure(err);
  }
}

export async function logoutAction() {
  await destroySession();
  return ok(undefined);
}
