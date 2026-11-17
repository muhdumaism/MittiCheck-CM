"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import type { BookingStatus, PaymentStatus } from "@prisma/client";
import { ExternalLink, FileText, FlaskConical, Phone, Printer } from "lucide-react";
import type { BookingDetail } from "@/lib/queries/booking-detail";
import { Button, buttonVariants } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/input";
import { StatusBadge, StatusTimeline } from "@/components/booking/status";
import { useErrorText } from "@/components/use-action-error";
import { changeStatusAction, updatePaymentAction } from "@/app/admin/bookings/actions";
import { formatPhone } from "@/lib/phone";
import { formatDate, formatDateTime, formatINR, formatTime } from "@/lib/utils";

export function BookingDetailPanel({ detail, onChanged }: { detail: BookingDetail; onChanged?: () => void }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const errText = useErrorText();
  const [to, setTo] = useState<BookingStatus | "">(detail.nextStatuses[0] ?? "");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();

  const changeStatus = () =>
    to &&
    start(async () => {
      const res = await changeStatusAction(detail.id, to, note);
      if (!res.ok) {
        toast.error(errText(res.error));
        return;
      }
      toast.success(t("admin.bookings.statusChanged", { status: t(`status.${to}`) }));
      setNote("");
      router.refresh();
      onChanged?.();
    });

  const setPayment = (p: PaymentStatus) =>
    start(async () => {
      const res = await updatePaymentAction(detail.id, p);
      if (!res.ok) toast.error(errText(res.error));
      else {
        toast.success(t("admin.bookings.paymentSaved"));
        router.refresh();
      }
    });

  return (
    <div className="flex flex-col gap-5 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={detail.status} />
        <span className="text-ink-2">
          {formatDate(detail.slot.date, locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {formatTime(detail.slot.startTime, locale)}
        </span>
      </div>

      {/* Primary workflow actions */}
      <div className="flex flex-wrap gap-2">
        {detail.status === "BOOKED" && (
          <Link href={`/admin/checkin?booking=${detail.id}`} className={buttonVariants({ size: "sm" })}>
            {t("admin.checkin.collect")}
          </Link>
        )}
        {(detail.status === "SAMPLE_COLLECTED" || detail.status === "IN_TESTING" || detail.status === "REPORT_READY") && (
          <Link href={`/admin/results/${detail.id}`} className={buttonVariants({ size: "sm", variant: detail.status === "REPORT_READY" ? "secondary" : "primary" })}>
            <FlaskConical aria-hidden /> {detail.status === "REPORT_READY" ? t("admin.results.revise") : t("admin.results.enter")}
          </Link>
        )}
        {detail.sample && (
          <Link href={`/admin/samples/${detail.sample.id}/label`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
            <Printer aria-hidden /> {t("admin.checkin.printLabel")}
          </Link>
        )}
        {detail.report && (
          <a href={`/api/reports/${detail.report.id}/pdf`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
            <FileText aria-hidden /> PDF v{detail.report.version}
          </a>
        )}
        {detail.report?.verifyCode && (
          <Link href={`/verify/${detail.report.verifyCode}`} target="_blank" className={buttonVariants({ size: "sm", variant: "ghost" })}>
            <ExternalLink aria-hidden /> {t("admin.reports.verifyPage")}
          </Link>
        )}
      </div>

      <section aria-labelledby="farmer-h" className="rounded-[10px] border border-border p-4">
        <h3 id="farmer-h" className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-2">
          {t("admin.bookings.farmer")}
        </h3>
        <Link href={`/admin/farmers/${detail.farmer.id}`} className="text-base font-semibold text-ink underline-offset-4 hover:underline">
          {detail.farmer.name || "—"}
        </Link>
        <p className="text-ink-2">
          {[detail.farmer.village, detail.farmer.district].filter(Boolean).join(", ")} · {t("admin.bookings.prefers", { language: detail.farmer.language.toUpperCase() })}
        </p>
        <a href={`tel:+91${detail.farmer.phone}`} className="mt-2 inline-flex min-h-10 items-center gap-1.5 font-semibold text-primary-ink">
          <Phone className="size-4" aria-hidden />
          <span className="tnum">{formatPhone(detail.farmer.phone)}</span>
        </a>
      </section>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Item label={t("bookings.field")} value={`${detail.farm.label} · ${detail.farm.village}`} />
        <Item label={t("reports.survey")} value={detail.farm.surveyNumber ?? "—"} />
        <Item label={t("reports.area")} value={t("common.acres", { value: detail.farm.areaAcres })} />
        <Item label={t("farms.irrigation")} value={t(`irrigation.${detail.farm.irrigation}`)} />
        <Item label={t("bookings.test")} value={`${locale === "hi" ? detail.test.nameHi : detail.test.name} · ${formatINR(detail.test.price, locale)}`} />
        <Item label={t("bookings.crop")} value={t(`crops.${detail.plannedCrop}`)} />
        <Item label={t("book.lab")} value={detail.lab.name} />
        <Item label={t("admin.bookings.created")} value={formatDateTime(new Date(detail.createdAt), locale)} />
        {detail.sample && <Item label={t("reports.sampleCode")} value={`${detail.sample.sampleCode} · ${detail.sample.depthCm} cm · ${t(`admin.checkin.conditions.${detail.sample.condition}`)}`} />}
        {detail.notes && <Item label={t("admin.bookings.notes")} value={detail.notes} />}
      </dl>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="pay-status" className="text-xs font-semibold uppercase tracking-wide text-ink-2">
          {t("admin.bookings.payment")}
        </label>
        <Select id="pay-status" value={detail.paymentStatus} onChange={(e) => setPayment(e.target.value as PaymentStatus)} disabled={pending} className="h-11 text-sm">
          {(["PENDING", "PAID", "WAIVED"] as const).map((p) => (
            <option key={p} value={p}>
              {t(`payment.${p}`)}
            </option>
          ))}
        </Select>
      </div>

      <section aria-labelledby="timeline-h">
        <h3 id="timeline-h" className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-2">
          {t("status.timeline")}
        </h3>
        <StatusTimeline status={detail.status} events={detail.events.map((e) => ({ ...e, note: e.note === "bulk" ? null : e.note, createdAt: new Date(e.createdAt) }))} />
      </section>

      {detail.nextStatuses.length > 0 && (
        <section aria-labelledby="change-h" className="rounded-[10px] border border-border bg-sunken/50 p-4">
          <h3 id="change-h" className="mb-3 text-sm font-semibold text-ink">
            {t("admin.bookings.changeStatus")}
          </h3>
          <div className="flex flex-col gap-3">
            <label className="sr-only" htmlFor="next-status">
              {t("admin.bookings.newStatus")}
            </label>
            <Select id="next-status" value={to} onChange={(e) => setTo(e.target.value as BookingStatus)} className="h-11 text-sm">
              {detail.nextStatuses.map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s}`)}
                </option>
              ))}
            </Select>
            <label className="sr-only" htmlFor="status-note">
              {t("admin.bookings.note")}
            </label>
            <Textarea id="status-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("admin.bookings.notePlaceholder")} maxLength={300} className="min-h-20 text-sm" />
            <Button onClick={changeStatus} loading={pending} variant={to === "CANCELLED" || to === "NO_SHOW" ? "danger-outline" : "primary"}>
              {t("admin.bookings.applyStatus")}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{label}</dt>
      <dd className="tnum break-words text-ink">{value}</dd>
    </div>
  );
}
