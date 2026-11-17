"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { LOCALES } from "@/i18n/locales";
import { setLocaleAction } from "@/app/actions/locale";
import { cn } from "@/lib/utils";

/** Each language is named in its own script (from the message file's languageName). */
export function LanguageSwitcher({ names, className, compact }: { names: Record<string, string>; className?: string; compact?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <Languages className="pointer-events-none absolute left-3 size-[18px] text-ink-2" aria-hidden />
      <label htmlFor="lang-switch" className="sr-only">
        {t("language")}
      </label>
      <select
        id="lang-switch"
        value={locale}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          start(async () => {
            await setLocaleAction(next);
            router.refresh();
          });
        }}
        className={cn(
          "h-12 appearance-none rounded-[8px] border border-border bg-surface pl-9 pr-8 text-sm font-semibold text-ink transition-colors hover:bg-sunken",
          compact && "h-10",
        )}
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} lang={l}>
            {names[l] ?? l}
          </option>
        ))}
      </select>
      <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute right-2.5 size-4 text-ink-3">
        <path d="M5.5 7.5 10 12l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </div>
  );
}
