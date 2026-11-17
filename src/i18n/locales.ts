// Supported locales are discovered from /messages at build time (see next.config.ts).
export const LOCALES: string[] = (process.env.NEXT_PUBLIC_LOCALES ?? "en,hi").split(",").filter(Boolean);
export const DEFAULT_LOCALE = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(v: unknown): v is string {
  return typeof v === "string" && LOCALES.includes(v);
}

export function resolveLocale(v: unknown): string {
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

export type Messages = Record<string, unknown>;

export async function loadMessages(locale: string): Promise<Messages> {
  const l = resolveLocale(locale);
  return (await import(`../../messages/${l}.json`)).default as Messages;
}
