import { prisma } from "@/lib/db";
import { getTranslator } from "@/i18n/translator";
import { sendSmsSafe } from "@/lib/sms";
import { getSmsTemplateOverrides } from "@/lib/settings";
import { displayVars } from "@/lib/notification-text";

export type NotificationType =
  | "booking_confirmed"
  | "booking_rescheduled"
  | "booking_cancelled"
  | "booking_no_show"
  | "sample_collected"
  | "in_testing"
  | "report_ready"
  | "report_revised"
  | "reminder";

/** These types also go out as SMS (spec §9). */
const SMS_TYPES: NotificationType[] = ["booking_confirmed", "reminder", "sample_collected", "report_ready"];

function fill(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/**
 * Writes an in-app notification in the farmer's language and, for the
 * important events, sends an SMS. Templates live in messages/<lang>.json
 * under notifications.<type>.{title,body} and sms.<type>; admins can
 * override SMS text from Settings.
 */
export async function notify(userId: string, type: NotificationType, vars: Record<string, string | number>, link?: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { phone: true, language: true } });
  if (!user) return;
  const { t, locale } = await getTranslator(user.language);
  const shown = displayVars(vars, locale);
  const title = t(`notifications.${type}.title`, shown);
  const body = t(`notifications.${type}.body`, shown);
  await prisma.notification.create({ data: { userId, type, title, body, params: vars, link } });

  if (SMS_TYPES.includes(type)) {
    const overrides = await getSmsTemplateOverrides();
    const base = process.env.APP_URL ?? "http://localhost:3000";
    const smsVars = { ...shown, link: link ? `${base}${link}` : base };
    const override = overrides[locale]?.[type];
    const text = override ? fill(override, smsVars) : t(`sms.${type}`, smsVars);
    await sendSmsSafe({ to: user.phone, body: text, template: type, vars: smsVars });
  }
}
