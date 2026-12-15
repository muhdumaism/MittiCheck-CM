import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getLanguageNames } from "@/i18n/language-names";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { PublicNav } from "@/components/public-nav";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Header + footer for the public reference pages (lab directory, soil guide, soil data). */
export async function PublicShell({ children }: { children: React.ReactNode }) {
  const [t, user, names] = await Promise.all([getTranslations(), getCurrentUser(), getLanguageNames()]);
  const home = user ? (user.role === "FARMER" ? "/app" : "/admin") : null;
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 rounded-[8px] bg-primary px-4 py-3 font-semibold text-primary-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t("common.skipToContent")}
      </a>
      <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-1.5 sm:px-6">
          <Brand label={t("meta.appName")} />
          <PublicNav
            className="ml-2 hidden md:flex"
            items={[
              { href: "/labs", label: t("datasets.nav.labs") },
              { href: "/guide", label: t("datasets.nav.guide") },
              { href: "/data", label: t("datasets.nav.data") },
            ]}
          />
          <div className="ml-auto flex items-center gap-2">
            <LanguageSwitcher names={names} compact />
            <Link href={home ?? "/login"} className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "hidden sm:inline-flex")}>
              {home ? t("landing.openApp") : t("landing.ctaSecondary")}
            </Link>
          </div>
        </div>
        <PublicNav
          className="no-scrollbar mx-auto flex max-w-6xl overflow-x-auto px-3 pb-1.5 md:hidden"
          items={[
            { href: "/labs", label: t("datasets.nav.labs") },
            { href: "/guide", label: t("datasets.nav.guide") },
            { href: "/data", label: t("datasets.nav.data") },
            { href: home ?? "/login", label: home ? t("landing.openApp") : t("landing.ctaSecondary") },
          ]}
        />
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {children}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-ink-2 sm:px-6">
          <p>{t("landing.footer")}</p>
          <p className="text-xs">{t("datasets.englishOnly")}</p>
        </div>
      </footer>
    </div>
  );
}
