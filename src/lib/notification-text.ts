import { formatDate, formatTime } from "@/lib/utils";

type Vars = Record<string, string | number>;
type Translate = (key: string, values?: Vars) => string;

/** Formats raw values for display: ISO dates and HH:MM times become localized text. */
export function displayVars(vars: Vars, locale: string): Vars {
  const out: Vars = { ...vars };
  if (typeof vars.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(vars.date)) out.date = formatDate(vars.date, locale, { weekday: "short", day: "numeric", month: "short" });
  if (typeof vars.time === "string" && /^\d{2}:\d{2}$/.test(vars.time)) out.time = formatTime(vars.time, locale);
  return out;
}

/**
 * Title and body of a notification in the viewer's language. Uses the stored params when present;
 * older rows without params fall back to the text saved when they were created.
 */
export function localizeNotification<T extends { type: string; title: string; body: string; params?: unknown }>(n: T, t: Translate, locale: string): Omit<T, "params"> {
  const { params: raw, ...rest } = n;
  const params = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Vars) : null;
  if (!params) return rest;
  const key = `notifications.${n.type}`;
  try {
    const vars = displayVars(params, locale);
    return { ...rest, title: t(`${key}.title`, vars), body: t(`${key}.body`, vars) };
  } catch {
    return rest;
  }
}
