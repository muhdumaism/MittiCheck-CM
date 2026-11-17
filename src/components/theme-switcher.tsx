"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type Choice = "light" | "dark" | "system";

function apply(choice: Choice) {
  const dark = choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function ThemeSwitcher({ compact }: { compact?: boolean }) {
  const t = useTranslations("common");
  const [choice, setChoice] = useState<Choice>("system");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mc-theme");
      if (saved === "light" || saved === "dark") setChoice(saved);
    } catch {
      /* ignore */
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem("mc-theme");
      } catch {
        /* ignore */
      }
      if (saved !== "light" && saved !== "dark") apply("system");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const set = (c: Choice) => {
    setChoice(c);
    try {
      if (c === "system") localStorage.removeItem("mc-theme");
      else localStorage.setItem("mc-theme", c);
    } catch {
      /* ignore */
    }
    apply(c);
  };

  const options: { value: Choice; label: string; icon: typeof Sun }[] = [
    { value: "light", label: t("themeLight"), icon: Sun },
    { value: "dark", label: t("themeDark"), icon: Moon },
    { value: "system", label: t("themeSystem"), icon: Monitor },
  ];

  return (
    <div role="radiogroup" aria-label={t("theme")} className={cn("inline-flex rounded-[8px] border border-border bg-sunken p-1", compact && "p-0.5")}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={choice === o.value}
          onClick={() => set(o.value)}
          title={o.label}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[6px] px-3 text-sm font-semibold transition-colors duration-150",
            compact ? "h-9" : "h-10",
            choice === o.value ? "bg-surface text-ink shadow-[0_0_0_1px_var(--border)]" : "text-ink-2 hover:text-ink",
          )}
        >
          <o.icon className="size-4" aria-hidden />
          <span className={cn(compact && "sr-only")}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
