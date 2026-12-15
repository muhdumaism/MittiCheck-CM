import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, CalendarCheck, PiggyBank, QrCode, Shovel, Smartphone, Sprout, TrendingUp } from "lucide-react";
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
      <section className="hero-photo relative isolate min-h-[760px] overflow-hidden bg-[#3b2a1c] sm:min-h-[740px] lg:min-h-[min(860px,100svh)]">
        <CropField />
        <div className="pointer-events-none relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <header className="pointer-events-auto flex items-center gap-3 py-2">
            <Brand label={t("meta.appName")} className="text-white" />
            <nav aria-label="MittiCheck" className="hidden md:block">
              <ul className="flex items-center gap-1">
                {navLinks.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex h-10 items-center rounded-[8px] px-3 text-sm font-semibold text-white/85 hover:bg-white/15 hover:text-white">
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
            <h1 className="rise text-[2.1rem] font-bold leading-[1.06] text-white [text-shadow:0_2px_18px_rgb(0_0_0/.35)] sm:text-5xl lg:text-[3.25rem]">
              {t.rich("landing.title", { hl: (chunks) => <span className="hl">{chunks}</span> })}
            </h1>
            <p className="rise mt-4 max-w-xl text-base text-white/90 [text-shadow:0_1px_12px_rgb(0_0_0/.4)] sm:text-lg" style={{ ["--d" as string]: 1 }}>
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

        {/* Why test: a quiet two-column passage, no tiles. */}
        <section aria-labelledby="why" className="reveal border-y border-border bg-primary-tint/50">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
            <div>
              <h2 id="why" className="text-2xl font-bold leading-tight text-ink sm:text-[2.25rem]">
                {t("landing.why.title")}
              </h2>
              <p className="mt-4 max-w-md text-lg text-ink-2">{t("landing.why.lead")}</p>
            </div>
            <ul className="flex flex-col gap-8">
              {why.map(({ key, icon: Icon }) => (
                <li key={key} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
                  <Icon className="mt-1 size-6 text-primary-ink" aria-hidden />
                  <div>
                    <h3 className="text-lg font-semibold text-ink">{t(`landing.why.items.${key}.title`)}</h3>
                    <p className="mt-1 max-w-[60ch] text-ink-2">{t(`landing.why.items.${key}.body`)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Labs: open columns led by the next free slot, the thing a farmer actually needs to know. */}
        <section aria-labelledby="labs" className="reveal mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="labs" className="text-2xl font-bold text-ink sm:text-[2.25rem]">
                {t("landing.labsTitle")}
              </h2>
              <p className="mt-2 max-w-2xl text-ink-2">{t("landing.labsLead")}</p>
            </div>
            <Link href="/labs" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary-ink underline-offset-4 hover:underline">
              {t("datasets.nav.labs")}
            </Link>
          </div>
          <ul className="mt-10 grid gap-y-10 md:grid-cols-3 md:gap-y-0">
            {labs.map((lab, i) => {
              const slot = nextFree[i];
              return (
                <li key={lab.id} className="flex flex-col gap-1.5 border-t border-border-strong pt-5 md:border-l md:border-t-0 md:px-6 md:pt-0 md:first:border-l-0 md:first:pl-0">
                  {slot ? (
                    <p>
                      <span className="tnum block text-2xl font-bold leading-tight text-primary-ink sm:text-[1.75rem]">
                        {formatDate(slot.date, locale, { weekday: "short", day: "numeric", month: "short" })}, {formatTime(slot.startTime, locale)}
                      </span>
                      <span className="text-sm text-ink-2">{t("landing.nextFreeLabel")}</span>
                    </p>
                  ) : (
                    <p className="text-lg font-semibold text-ink-2">{t("landing.noFreeSlot")}</p>
                  )}
                  <h3 className="mt-4 text-base font-semibold leading-snug text-ink">{lab.name}</h3>
                  <p className="text-sm text-ink-2">{lab.address}</p>
                  <p className="text-sm text-ink-2">{t("landing.labHours", { open: formatTime(lab.openTime, locale), close: formatTime(lab.closeTime, locale) })}</p>
                  {lab.phone && (
                    <a className="tnum inline-flex min-h-11 items-center self-start text-sm font-semibold text-primary-ink underline-offset-4 hover:underline" href={`tel:${lab.phone}`}>
                      {lab.phone}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* Prices as a soil profile: each test is a layer, thicker the more it measures; the fullest test sits deepest. */}
        <section aria-labelledby="prices" className="reveal border-t border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="prices" className="text-2xl font-bold text-ink sm:text-[2.25rem]">
              {t("landing.pricesTitle")}
            </h2>
            <p className="mt-2 max-w-2xl text-ink-2">{t("landing.pricesLead")}</p>
            <ol className="soil-profile mt-10 overflow-hidden rounded-[22px]">
              {[...tests]
                .sort((a, b) => paramCount(a) - paramCount(b) || a.price - b.price)
                .map((tt, i) => {
                  const params = tt.parameters as string[];
                  const best = tt.id === fullest?.id;
                  return (
                    <li
                      key={tt.id}
                      className={cn("soil-layer grid items-center gap-x-6 gap-y-3 px-5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:px-8", `soil-layer-${Math.min(i, 3)}`)}
                      style={{ paddingBlock: `${14 + params.length * 2}px` }}
                    >
                      <div>
                        <h3 className="text-lg font-semibold leading-snug">
                          {locale === "hi" ? tt.nameHi : tt.name}
                          {best && <span className="ml-2 align-middle text-sm font-semibold opacity-90">({t("landing.popular")})</span>}
                        </h3>
                        <p className="mt-1 text-sm opacity-85">
                          {t("landing.parameters", { count: params.length })}: {params.map((p) => t(`params.short.${p}`)).join(", ")}
                        </p>
                      </div>
                      <p className="text-sm opacity-90">
                        <span className="tnum text-3xl font-bold">{formatINR(tt.price, locale)}</span>
                        <span className="block">{t("landing.turnaround", { count: tt.turnaroundDays })}</span>
                      </p>
                      <Link href={bookHref} className="soil-book inline-flex min-h-11 items-center justify-center justify-self-start rounded-full px-5 text-sm font-semibold sm:justify-self-end">
                        {t("landing.bookThis")}
                      </Link>
                    </li>
                  );
                })}
            </ol>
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
