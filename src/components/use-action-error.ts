"use client";

import { useTranslations } from "next-intl";

/** Turns an ActionResult error key into text in the user's language. */
export function useErrorText() {
  const t = useTranslations("errors");
  return (key: string | undefined, values?: Record<string, string | number>) => {
    if (!key) return "";
    return t.has(key) ? t(key, values) : t("unexpected");
  };
}
