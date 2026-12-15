import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, BadgeCheck, CalendarCheck, PiggyBank, QrCode, Shovel, Smartphone, Sprout, TrendingUp } from "lucide-react";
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

/** The example report in the hero (illustrative values, labelled as an example). */
const SAMPLE = [
  { key: "ph", level: "normal", fill: 62, color: "#b9ee88" },
  { key: "n", level: "low", fill: 24, color: "#ffb36b" },
  { key: "p", level: "medium", fill: 52, color: "#ffe08a" },
  { key: "k", level: "high", fill: 84, color: "#8fe3c0" },
] as const;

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

      {/* Hero: ploughed field at sunrise, deep green behind the words, an example report on the right. */}
      <section className="hero-photo relative isolate overflow-hidden bg-[#0f2a18]">
        <CropField />
        <div className="relative z-10 mx-auto flex min-h-[720px] max-w-6xl flex-col px-4 sm:px-6 lg:min-h-[min(820px,100svh)]">
          <header className="flex items-center gap-3 py-2">
            <Brand label={t("meta.appName")} className="text-white" />
            <nav aria-label="MittiCheck" className="hidden md:block">
              <ul className="flex items-center gap-1">
                {navLinks.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex h-10 items-center rounded-[8px] px-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <LanguageSwitcher names={names} compact />
              <Link href={home ?? "/login"} className="hidden h-10 items-center rounded-[8px] border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 sm:inline-flex">
                {home ? t("landing.openApp") : t("landing.ctaSecondary")}
              </Link>
            </div>
          </header>

          <div id="main" className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:py-6">
            <div>
              <h1 className="rise max-w-[15ch] text-[2.35rem] font-extrabold leading-[1.04] tracking-[-0.025em] text-white sm:text-6xl lg:text-[4rem] [:lang(hi)_&]:max-w-[18ch] [:lang(hi)_&]:leading-[1.2]">
                {t.rich("landing.title", { hl: (chunks) => <span className="hl">{chunks}</span> })}
              </h1>
              <p className="rise mt-5 max-w-[34rem] text-base leading-relaxed text-white/85 sm:text-lg" style={{ ["--d" as string]: 1 }}>
                {t("landing.lead")}
              </p>
              <div className="rise mt-8 flex flex-wrap items-center gap-3" style={{ ["--d" as string]: 2 }}>
                <Link href={bookHref} className="hero-cta inline-flex h-13 items-center gap-2 rounded-[10px] px-6 text-base font-bold">
                  {t("landing.cta")} <ArrowRight className="size-5" aria-hidden />
                </Link>
                <a href="#verify" className="inline-flex h-13 items-center gap-2 rounded-[10px] border border-white/35 px-5 text-base font-semibold text-white transition-colors hover:bg-white/10">
                  <QrCode className="size-5" aria-hidden /> {t("landing.verifyCta")}
                </a>
              </div>
              <ul className="rise mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/80" style={{ ["--d" as string]: 3 }}>
                {(["labs", "phone", "language"] as const).map((k) => (
                  <li key={k} className="inline-flex items-center gap-1.5">
                    <BadgeCheck className="size-4 text-[#b9ee88]" aria-hidden /> {t(`landing.points.${k}`)}
                  </li>
                ))}
              </ul>
            </div>

            {/* An example of what the farmer receives. */}
            <figure className="rise glass hidden max-w-sm justify-self-end rounded-[18px] p-5 text-white md:block" style={{ ["--d" as string]: 3 }} aria-label={t("landing.sample.label")}>
              <div className="flex items-center justify-between gap-3">
                <figcaption>
                  <span className="block text-base font-bold">{t("landing.sample.title")}</span>
                  <span className="text-xs text-white/70">{t("landing.sample.label")}</span>
                </figcaption>
                <span className="rounded-full bg-[#0c2a17]/70 px-2.5 py-1 text-xs font-semibold text-[#d6f7b4]">{t("landing.sample.ready")}</span>
              </div>
              <dl className="mt-4 flex flex-col gap-2.5">
                {SAMPLE.map((r) => (
                  <div key={r.key} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between text-sm">
                      <dt className="text-white/85">{t(`landing.sample.${r.key}`)}</dt>
                      <dd className="font-semibold" style={{ color: r.color }}>
                        {t(`landing.sample.${r.level}`)}
                      </dd>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden>
                      <div className="h-full rounded-full" style={{ width: `${r.fill}%`, background: r.color }} />
                    </div>
                  </div>
                ))}
              </dl>
              <p className="mt-4 flex gap-2 rounded-[12px] bg-black/25 p-3 text-sm leading-snug text-white/90">
                <Sprout className="mt-0.5 size-4 shrink-0 text-[#b9ee88]" aria-hidden />
                {t("landing.sample.advice")}
              </p>
            </figure>
          </div>

          {/* Live figures from the database, on a frosted strip along the bottom of the photo. */}
          {stats.length > 0 && (
            <section aria-label={t("landing.trust")} className="pb-6">
              <ul className="glass grid grid-cols-2 overflow-hidden rounded-[16px] sm:grid-cols-4">
                {stats.map((s, i) => (
                  <li key={s.label} className={cn("flex flex-col px-4 py-4 sm:px-6", i > 0 && "sm:border-l sm:border-white/15", i % 2 === 1 && "border-l border-white/15", i > 1 && "border-t border-white/15 sm:border-t-0")}>
                    <span className="tnum bg-gradient-to-r from-[#d6f7b4] to-[#ffd08a] bg-clip-text text-2xl font-extrabold text-transparent sm:text-3xl">{s.value}</span>
                    <span className="text-sm text-white/80">{s.label}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </section>

      <main>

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
