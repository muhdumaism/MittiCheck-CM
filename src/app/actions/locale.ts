"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, isLocale } from "@/i18n/locales";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

/** Switch UI language. Signed-in users also get it saved to their profile (used for SMS, notifications and the PDF). */
export async function setLocaleAction(locale: string) {
  if (!isLocale(locale)) return { ok: false as const };
  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, { sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  const user = await getCurrentUser();
  if (user && user.language !== locale) await prisma.user.update({ where: { id: user.id }, data: { language: locale } });
  revalidatePath("/", "layout");
  return { ok: true as const };
}
