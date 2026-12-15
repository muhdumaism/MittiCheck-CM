import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, CalendarCheck, MapPin, Phone, PiggyBank, QrCode, Shovel, Smartphone, Sprout, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getLanguageNames } from "@/i18n/language-names";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { CropField } from "@/components/landing/crop-field";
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
  const bookHref = home ? (user?.role === "FARMER" ? "/app/book" : "/admin") : "/login?next=/app/book";
  const paramCount = (x: { parameters: unknown }) => (x.parameters as string[]).length;
  const fullest = [...tests].sort((a, b) => paramCount(b) - paramCount(a) || a.price - b.price)[0];

  const stats = tests.length
    ? [
        { value: String(labs.length), label: t("landing.stats.labs") },
        { value: formatINR(Math.min(...tests.map((x) => x.price)), locale), label: t("landing.stats.from") },
        { value: String(Math.min(...tests.map((x) => x.turnaroundDays))), label: t("landing.stats.days") },
        { value: String(Math.max(...tests.map(paramCount))), label: t("landing.stats.params") },
      ]
    : [];
  const steps = [
    { key: "book", icon: CalendarCheck },
    { key: "sample", icon: Shovel },
    { key: "report", icon: Smartphone },
  ] as const;
  const why = [
    { key: "save", icon: PiggyBank },
    { key: "crop", icon: Sprout },
    { key: "track", icon: TrendingUp },
  ] as const;
  const navLinks = (["labs", "guide", "data"] as const).map((k) => ({ href: `/${k}`, label: t(`datasets.nav.${k}`) }));

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-[8px] bg-primary px-4 py-3 font-semibold text-primary-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t("common.skipToContent")}
      </a>

      {/* Hero: the headline sits in the sky; the field below grows a crop wherever you hover. */}
      <section className="relative isolate min-h-[780px] overflow-hidden sm:min-h-[760px] lg:min-h-[min(880px,100svh)]">
        <CropField />
        <div className="pointer-events-none relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <header className="pointer-events-auto flex items-center gap-3 py-2">
            <Brand label={t("meta.appName")} />
            <nav aria-label="MittiCheck" className="hidden md:block">
              <ul className="flex items-center gap-1">
                {navLinks.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex h-10 items-center rounded-[8px] px-3 text-sm font-semibold text-ink-2 hover:bg-surface/60 hover:text-ink">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <LanguageSwitcher names={names} compact />
              <Link href={home ?? "/login"} className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "hidden sm:inline-flex")}>
                {home ? t("landing.openApp") : t("landing.ctaSecondary")}
              </Link>
            </div>
          </header>

          <div id="main" className="max-w-2xl pb-6 pt-6 sm:pt-12">
            <h1 className="rise text-[2.1rem] font-bold leading-[1.06] text-ink sm:text-5xl lg:text-[3.25rem]">
              {t.rich("landing.title", { hl: (chunks) => <span className="hl">{chunks}</span> })}
            </h1>
            <p className="rise mt-4 max-w-xl text-base text-ink-2 sm:text-lg" style={{ ["--d" as string]: 1 }}>
              {t("landing.lead")}
            </p>
            <div className="rise pointer-events-auto mt-6 flex flex-wrap gap-3" style={{ ["--d" as string]: 2 }}>
              <Link href={bookHref} className={buttonVariants({ size: "lg" })}>
                {t("landing.cta")} <ArrowRight aria-hidden />
              </Link>
              <Link href={home ?? "/login"} className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "sm:hidden")}>
                {home ? t("landing.openApp") : t("landing.ctaSecondary")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main>
        {/* Live figures from the database. */}
        {stats.length > 0 && (
          <section aria-label={t("landing.trust")} className="border-b border-border bg-surface">
            <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-border px-0 sm:grid-cols-4">
              {stats.map((s) => (
                <li key={s.label} className="flex flex-col bg-surface px-4 py-5 sm:px-6">
                  <span className="tnum text-2xl font-bold text-primary-ink sm:text-3xl">{s.value}</span>
                  <span className="text-sm text-ink-2">{s.label}</span>
                </li>
              ))}
            </ul>
            <p className="mx-auto max-w-6xl px-4 pb-4 text-xs text-ink-3 sm:px-6">{t("landing.trust")}</p>
          </section>
        )}

        {/* How it works */}
        <section aria-labelledby="how" className="reveal mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 id="how" className="text-2xl font-bold text-ink sm:text-3xl">
            {t("landing.howTitle")}
          </h2>
          <ol className="relative mt-8 grid gap-5 md:grid-cols-3">
            <span aria-hidden className="absolute left-[27px] top-14 bottom-14 border-l-2 border-dashed border-border-strong md:left-14 md:right-14 md:top-[27px] md:bottom-auto md:border-l-0 md:border-t-2" />
            {steps.map(({ key, icon: Icon }, i) => (
              <li key={key} className="relative flex gap-4 md:flex-col">
                <span className="relative z-10 inline-flex size-14 shrink-0 items-center justify-center rounded-[16px] bg-primary text-primary-fg shadow-[0_10px_24px_-12px_var(--primary)]">
                  <Icon className="size-6" aria-hidden />
                  <span className="tnum absolute -right-1.5 -top-1.5 inline-flex size-6 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">{i + 1}</span>
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-ink">{t(`landing.steps.${key}.title`)}</h3>
                  <p className="mt-1 text-ink-2">{t(`landing.steps.${key}.body`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Why test */}
        <section aria-labelledby="why" className="reveal border-y border-border bg-primary-tint/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 id="why" className="text-2xl font-bold text-ink sm:text-3xl">
              {t("landing.why.title")}
            </h2>
            <p className="mt-2 max-w-2xl text-ink-2">{t("landing.why.lead")}</p>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {why.map(({ key, icon: Icon }) => (
                <li key={key} className="rounded-[16px] border border-border bg-surface p-5">
                  <Icon className="size-7 text-primary-ink" aria-hidden />
                  <h3 className="mt-3 text-lg font-semibold text-ink">{t(`landing.why.items.${key}.title`)}</h3>
                  <p className="mt-1 text-ink-2">{t(`landing.why.items.${key}.body`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Labs */}
        <section aria-labelledby="labs" className="reveal mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="labs" className="text-2xl font-bold text-ink sm:text-3xl">
                {t("landing.labsTitle")}
              </h2>
              <p className="mt-2 max-w-2xl text-ink-2">{t("landing.labsLead")}</p>
            </div>
            <Link href="/labs" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary-ink underline-offset-4 hover:underline">
              {t("datasets.nav.labs")} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {labs.map((lab, i) => {
              const slot = nextFree[i];
              return (
                <li key={lab.id} className="flex flex-col gap-3 rounded-[16px] border border-border bg-surface p-5">
                  <h3 className="text-base font-semibold leading-snug text-ink">{lab.name}</h3>
                  <p className="flex items-start gap-1.5 text-sm text-ink-2">
                    <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                    {lab.address}
                  </p>
                  {lab.phone && (
                    <p className="flex items-center gap-1.5 text-sm text-ink-2">
                      <Phone className="size-4 shrink-0" aria-hidden />
                      <a className="tnum inline-flex min-h-11 items-center underline-offset-4 hover:underline" href={`tel:${lab.phone}`}>
                        {lab.phone}
                      </a>
                    </p>
                  )}
                  <p className="text-sm text-ink-2">{t("landing.labHours", { open: formatTime(lab.openTime, locale), close: formatTime(lab.closeTime, locale) })}</p>
                  <p className={cn("mt-auto inline-flex items-center gap-2 self-start rounded-full px-3 py-1.5 text-sm font-semibold", slot ? "bg-ok-bg text-ok" : "bg-sunken text-ink-2")}>
                    {slot && (
                      <span className="relative inline-flex size-2.5" aria-hidden>
                        <span className="ping absolute inset-0 rounded-full bg-ok" />
                        <span className="relative size-2.5 rounded-full bg-ok" />
                      </span>
                    )}
                    {slot ? t("landing.nextFree", { date: `${formatDate(slot.date, locale, { weekday: "short", day: "numeric", month: "short" })}, ${formatTime(slot.startTime, locale)}` }) : t("landing.noFreeSlot")}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Prices */}
        <section aria-labelledby="prices" className="reveal border-y border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 id="prices" className="text-2xl font-bold text-ink sm:text-3xl">
              {t("landing.pricesTitle")}
            </h2>
            <p className="mt-2 max-w-2xl text-ink-2">{t("landing.pricesLead")}</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {tests.map((tt) => {
                const params = tt.parameters as string[];
                const best = tt.id === fullest?.id;
                return (
                  <li key={tt.id} className={cn("relative flex flex-col gap-3 rounded-[16px] border bg-bg p-5", best ? "border-primary shadow-[0_18px_40px_-24px_var(--primary)]" : "border-border")}>
                    {best && <span className="absolute -top-3 left-5 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-white">{t("landing.popular")}</span>}
                    <h3 className="text-base font-semibold leading-snug text-ink">{locale === "hi" ? tt.nameHi : tt.name}</h3>
                    <p className="tnum text-3xl font-bold text-ink">{formatINR(tt.price, locale)}</p>
                    <p className="text-sm text-ink-2">
                      {t("landing.turnaround", { count: tt.turnaroundDays })} · {t("landing.parameters", { count: params.length })}
                    </p>
                    <p className="text-xs text-ink-2">{params.map((p) => t(`params.short.${p}`)).join(", ")}</p>
                    <Link href={bookHref} className={cn(buttonVariants({ variant: best ? "primary" : "secondary" }), "mt-auto")}>
                      {t("landing.bookThis")}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Verify */}
        <section aria-labelledby="verify" className="reveal bg-primary text-primary-fg">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-[auto_1fr_minmax(0,380px)] md:items-center">
            <QrCode className="hidden size-24 opacity-90 md:block" aria-hidden />
            <div>
              <h2 id="verify" className="text-2xl font-bold sm:text-3xl">
                {t("landing.verifyTitle")}
              </h2>
              <p className="mt-2 max-w-xl opacity-90">{t("landing.verifyBody")}</p>
            </div>
            <form action="/verify" method="get" className="flex flex-col gap-2">
              <label htmlFor="verify-code" className="text-sm font-semibold">
                {t("landing.verifyLabel")}
              </label>
              <div className="flex gap-2">
                <Input id="verify-code" name="code" required minLength={4} maxLength={12} autoCapitalize="characters" className="tnum uppercase" placeholder="DEMO0001" />
                <button type="submit" className={cn(buttonVariants({ variant: "secondary" }), "shrink-0")}>
                  {t("landing.verifyCta")}
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Closing call to action */}
        <section aria-labelledby="final" className="reveal mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h2 id="final" className="mx-auto max-w-2xl text-2xl font-bold text-ink sm:text-4xl">
            {t("landing.final.title")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-ink-2">{t("landing.final.body")}</p>
          <Link href={bookHref} className={cn(buttonVariants({ size: "lg" }), "mt-7")}>
            {t("landing.cta")} <ArrowRight aria-hidden />
          </Link>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>{t("landing.footer")}</p>
          <nav aria-label={t("landing.footerStaff")}>
            <ul className="flex flex-wrap gap-x-4">
              {[...navLinks, { href: "/login", label: t("landing.footerStaff") }].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-11 items-center font-semibold text-primary-ink underline-offset-4 hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  );
}
