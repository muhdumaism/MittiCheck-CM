import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/lib/auth/session";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { getLanguageNames } from "@/i18n/language-names";
import { revealOtpInUi } from "@/lib/sms";
import { LoginFlow } from "./login-flow";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("login.title"), description: t("meta.description") };
}

const DEMO_ACCOUNTS = [
  { phone: "9800000001", key: "farmer" },
  { phone: "9000000002", key: "staffNashik" },
  { phone: "9000000003", key: "staffLudhiana" },
  { phone: "9000000001", key: "admin" },
] as const;

function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ step?: string; next?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const needsProfile = !!user && user.role === "FARMER" && !user.name;
  if (user && !needsProfile) redirect(safeNext(sp.next) ?? (user.role === "FARMER" ? "/app" : "/admin"));

  const t = await getTranslations();
  const names = await getLanguageNames();
  const showDemo = revealOtpInUi();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <Brand label={t("meta.appName")} />
        <LanguageSwitcher names={names} />
      </header>
      <main id="main" className="mx-auto grid w-full max-w-5xl flex-1 gap-10 px-4 pb-12 pt-4 sm:px-6 md:grid-cols-[1fr_minmax(0,420px)] md:pt-12">
        <section className="hidden md:block">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">{t("meta.appName")}</p>
          <h1 className="mt-2 max-w-md text-2xl font-bold text-ink">{t("login.sideTitle")}</h1>
          <ul className="mt-6 max-w-md space-y-4 text-ink-2">
            {(["one", "two", "three"] as const).map((k, i) => (
              <li key={k} className="flex gap-3">
                <span className="tnum mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border-strong text-sm font-bold text-ink">{i + 1}</span>
                <span>{t(`login.side.${k}`)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="login-title">
          <LoginFlow
            initialStep={needsProfile ? "profile" : "phone"}
            next={safeNext(sp.next)}
            languageNames={names}
            defaults={{ language: user?.language, phone: user?.phone }}
            demoAccounts={showDemo ? DEMO_ACCOUNTS.map((d) => ({ phone: d.phone, label: t(`login.demo.${d.key}`) })) : undefined}
          />
        </section>
      </main>
    </div>
  );
}
