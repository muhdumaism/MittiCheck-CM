import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CalendarPlus, CheckCircle2, MapPin, Clock } from "lucide-react";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { buttonVariants } from "@/components/ui/button";
import { SamplingGuide } from "@/components/farmer/sampling-guide";
import { cn, formatDate, formatINR, formatTime } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("book");
  return { title: t("successTitle") };
}

export default async function BookingSuccess({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(["FARMER"]);
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const b = await prisma.booking.findFirst({ where: { id, farmerId: user.id }, include: { slot: { include: { lab: true } }, testType: true, farm: true } });
  if (!b) notFound();

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-[10px] border border-ok/30 bg-ok-bg/60 p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-7 shrink-0 text-ok" aria-hidden />
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-ink sm:text-2xl">{t("book.successTitle")}</h1>
            <p className="mt-1 text-ink-2">{t("book.successBody")}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-1 rounded-[8px] border border-border bg-surface px-4 py-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-2">{t("book.bookingCode")}</span>
          <span className="tnum text-2xl font-bold tracking-wide text-ink" data-testid="booking-code">
            {b.code}
          </span>
          <dl className="mt-3 grid gap-1.5 text-sm text-ink-2">
            <div className="flex items-center gap-2">
              <dt className="sr-only">{t("bookings.when")}</dt>
              <Clock className="size-4 shrink-0" aria-hidden />
              <dd className="tnum">
                {formatDate(b.slot.date, locale, { weekday: "long", day: "numeric", month: "long" })}, {formatTime(b.slot.startTime, locale)} – {formatTime(b.slot.endTime, locale)}
              </dd>
            </div>
            <div className="flex items-start gap-2">
              <dt className="sr-only">{t("book.lab")}</dt>
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
              <dd>
                {b.slot.lab.name}, {b.slot.lab.address}
              </dd>
            </div>
            <div>
              <dt className="sr-only">{t("bookings.test")}</dt>
              <dd>
                {b.farm.label} · {locale === "hi" ? b.testType.nameHi : b.testType.name} · <span className="tnum font-semibold text-ink">{formatINR(b.testType.price, locale)}</span> ({t("payment.PENDING")})
              </dd>
            </div>
          </dl>
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <a href={`/api/bookings/${b.id}/ics`} download className={buttonVariants({ variant: "secondary", size: "lg" })}>
            <CalendarPlus aria-hidden /> {t("book.addToCalendar")}
          </a>
          <Link href="/app/bookings" className={cn(buttonVariants({ size: "lg" }))}>
            {t("book.goToBookings")}
          </Link>
        </div>
      </section>
      <SamplingGuide />
    </div>
  );
}
