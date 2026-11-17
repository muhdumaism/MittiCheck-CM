import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, MapPin, Phone, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getLanguageNames } from "@/i18n/language-names";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatDate, formatINR, formatTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [t, locale, user, names] = await Promise.all([getTranslations(), getLocale(), getCurrentUser(), getLanguageNames()]);
  const now = new Date();
  const [labs, tests] = await Promise.all([
    prisma.lab.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.testType.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const nextFree = await Promise.all(
    labs.map((lab) =>
      prisma.slot.findFirst({
        where: { labId: lab.id, isBlocked: false, startsAt: { gt: now }, bookedCount: { lt: prisma.slot.fields.capacity } },
        orderBy: { startsAt: "asc" },
      }),
    ),
  );
  const home = user ? (user.role === "FARMER" ? "/app" : "/admin") : null;
  const steps = ["book", "sample", "report"] as const;

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-[8px] bg-primary px-4 py-3 font-semibold text-primary-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t("common.skipToContent")}
      </a>
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Brand label={t("meta.appName")} />
          <div className="flex items-center gap-2">
            <LanguageSwitcher names={names} />
            <Link href={home ?? "/login"} className={cn(buttonVariants({ variant: "secondary" }), "hidden sm:inline-flex")}>
              {home ? t("landing.openApp") : t("landing.ctaSecondary")}
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Intro */}
        <section className="mx-auto max-w-5xl px-4 pb-12 pt-10 sm:px-6 sm:pt-16">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">{t("landing.eyebrow")}</p>
          <h1 className="mt-3 max-w-2xl text-2xl font-bold leading-tight text-ink sm:text-[2.5rem] sm:leading-[1.15]">{t("landing.title")}</h1>
          <p className="mt-4 max-w-2xl text-base text-ink-2 sm:text-lg">{t("landing.lead")}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href={home ? (user?.role === "FARMER" ? "/app/book" : "/admin") : "/login?next=/app/book"} className={buttonVariants({ size: "lg" })}>
              {t("landing.cta")} <ArrowRight aria-hidden />
            </Link>
            <Link href={home ?? "/login"} className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "sm:hidden")}>
              {home ? t("landing.openApp") : t("landing.ctaSecondary")}
            </Link>
          </div>
        </section>

        {/* How it works: horizontal timeline */}
        <section aria-labelledby="how" className="border-y border-border bg-surface">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
            <h2 id="how" className="text-xl font-bold text-ink">
              {t("landing.howTitle")}
            </h2>
            <ol className="relative mt-8 grid gap-8 sm:grid-cols-3 sm:gap-6">
              <span aria-hidden className="absolute left-[19px] top-10 bottom-10 w-0.5 bg-border sm:left-10 sm:right-10 sm:top-[19px] sm:bottom-auto sm:h-0.5 sm:w-auto" />
              {steps.map((s, i) => (
                <li key={s} className="relative flex gap-4 sm:flex-col sm:gap-4">
                  <span className="tnum relative z-10 inline-flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-surface text-base font-bold text-primary-ink">{i + 1}</span>
                  <div>
                    <h3 className="text-base font-semibold text-ink">{t(`landing.steps.${s}.title`)}</h3>
                    <p className="mt-1 text-sm text-ink-2">{t(`landing.steps.${s}.body`)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Labs */}
        <section aria-labelledby="labs" className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <h2 id="labs" className="text-xl font-bold text-ink">
            {t("landing.labsTitle")}
          </h2>
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {labs.map((lab, i) => {
              const slot = nextFree[i];
              return (
                <li key={lab.id} className="grid gap-2 py-5 sm:grid-cols-[1.4fr_1fr] sm:gap-6">
                  <div>
                    <h3 className="text-base font-semibold text-ink">{lab.name}</h3>
                    <p className="mt-1 flex items-start gap-1.5 text-sm text-ink-2">
                      <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                      {lab.address}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-2">
                      <Phone className="size-4 shrink-0" aria-hidden />
                      <a className="tnum inline-flex min-h-11 items-center underline-offset-4 hover:underline" href={`tel:${lab.phone}`}>
                        {lab.phone}
                      </a>
                    </p>
                  </div>
                  <div className="text-sm sm:text-right">
                    <p className="text-ink-2">{t("landing.labHours", { open: formatTime(lab.openTime, locale), close: formatTime(lab.closeTime, locale) })}</p>
                    <p className={cn("mt-1 font-semibold", slot ? "text-primary-ink" : "text-ink-2")}>
                      {slot ? t("landing.nextFree", { date: `${formatDate(slot.date, locale, { weekday: "short", day: "numeric", month: "short" })}, ${formatTime(slot.startTime, locale)}` }) : t("landing.noFreeSlot")}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Prices */}
        <section aria-labelledby="prices" className="border-y border-border bg-surface">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
            <h2 id="prices" className="text-xl font-bold text-ink">
              {t("landing.pricesTitle")}
            </h2>
            <ul className="mt-6 divide-y divide-border">
              {tests.map((tt) => {
                const params = tt.parameters as string[];
                return (
                  <li key={tt.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-ink">{locale === "hi" ? tt.nameHi : tt.name}</h3>
                      <p className="mt-0.5 max-w-xl text-sm text-ink-2">{locale === "hi" && tt.descriptionHi ? tt.descriptionHi : tt.description}</p>
                      <p className="mt-1.5 text-xs text-ink-2">
                        {t("landing.parameters", { count: params.length })} · {params.map((p) => t(`params.short.${p}`)).join(", ")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-baseline gap-3 sm:flex-col sm:items-end sm:gap-0.5">
                      <span className="tnum text-lg font-bold text-ink">{formatINR(tt.price, locale)}</span>
                      <span className="text-sm text-ink-2">{t("landing.turnaround", { count: tt.turnaroundDays })}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Verify */}
        <section aria-labelledby="verify" className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-[1fr_minmax(0,380px)] sm:items-end">
            <div>
              <h2 id="verify" className="flex items-center gap-2 text-xl font-bold text-ink">
                <ShieldCheck className="size-6 text-primary-ink" aria-hidden /> {t("landing.verifyTitle")}
              </h2>
              <p className="mt-2 max-w-xl text-ink-2">{t("landing.verifyBody")}</p>
            </div>
            <form action="/verify" method="get" className="flex flex-col gap-2">
              <label htmlFor="verify-code" className="text-sm font-semibold text-ink">
                {t("landing.verifyLabel")}
              </label>
              <div className="flex gap-2">
                <Input id="verify-code" name="code" required minLength={4} maxLength={12} autoCapitalize="characters" className="tnum uppercase" placeholder="DEMO0001" />
                <button type="submit" className={buttonVariants({ variant: "secondary" })}>
                  {t("landing.verifyCta")}
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>{t("landing.footer")}</p>
          <Link href="/login" className="inline-flex min-h-12 items-center font-semibold text-primary-ink underline-offset-4 hover:underline">
            {t("landing.footerStaff")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
