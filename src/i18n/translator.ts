import { createTranslator } from "next-intl";
import { loadMessages, resolveLocale } from "./locales";

export type TFn = (key: string, values?: Record<string, string | number>) => string;

/** A translator usable outside React rendering (notifications, SMS, PDFs, cron). */
export async function getTranslator(locale: string) {
  const l = resolveLocale(locale);
  const messages = await loadMessages(l);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const t = createTranslator({ locale: l, messages: messages as any }) as unknown as TFn;
  const has = (key: string) => {
    let node: unknown = messages;
    for (const part of key.split(".")) {
      if (!node || typeof node !== "object") return false;
      node = (node as Record<string, unknown>)[part];
    }
    return typeof node === "string";
  };
  return { t, has, locale: l, messages };
}
