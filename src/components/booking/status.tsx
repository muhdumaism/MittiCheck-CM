import { useLocale, useTranslations } from "next-intl";
import type { BookingStatus } from "@prisma/client";
import { Check, CircleSlash, FlaskConical, PackageCheck, CalendarCheck, FileCheck2, UserX } from "lucide-react";
import { FLOW } from "@/lib/booking/rules";
import { cn, formatDateTime } from "@/lib/utils";

const STATUS_STYLE: Record<BookingStatus, string> = {
  BOOKED: "bg-sunken text-ink border-border-strong",
  SAMPLE_COLLECTED: "bg-medium-bg text-medium border-medium/25",
  IN_TESTING: "bg-medium-bg text-medium border-medium/25",
  REPORT_READY: "bg-ok-bg text-ok border-ok/25",
  CANCELLED: "bg-sunken text-ink-2 border-border",
  NO_SHOW: "bg-low-bg text-low border-low/25",
};

export const STATUS_ICON = {
  BOOKED: CalendarCheck,
  SAMPLE_COLLECTED: PackageCheck,
  IN_TESTING: FlaskConical,
  REPORT_READY: FileCheck2,
  CANCELLED: CircleSlash,
  NO_SHOW: UserX,
} as const;

export function StatusBadge({ status, className }: { status: BookingStatus; className?: string }) {
  const t = useTranslations("status");
  const Icon = STATUS_ICON[status];
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold", STATUS_STYLE[status], className)}>
      <Icon className="size-3.5" aria-hidden strokeWidth={2.25} />
      {t(status)}
    </span>
  );
}

/** Compact horizontal 4-step progress for the home card. */
export function StatusStepper({ status, compact }: { status: BookingStatus; compact?: boolean }) {
  const t = useTranslations("status");
  const current = FLOW.indexOf(status);
  if (compact) {
    // Slim bar with only the current step named (used on the home screen).
    return (
      <div>
        <div className="grid grid-cols-4 gap-1" aria-hidden>
          {FLOW.map((s, i) => (
            <span key={s} className={cn("h-1.5 rounded-full", i <= current ? "bg-primary" : "bg-sunken")} />
          ))}
        </div>
        <p className="mt-1.5 text-xs font-semibold text-ink-2">{t("stepOf", { step: current + 1, total: FLOW.length, status: t(status) })}</p>
      </div>
    );
  }
  return (
    <ol className="grid grid-cols-4 gap-1.5" aria-label={t("timeline")}>
      {FLOW.map((s, i) => {
        const done = i <= current;
        return (
          <li key={s} className="flex min-w-0 flex-col gap-1.5" aria-current={i === current ? "step" : undefined}>
            <span className={cn("h-1.5 rounded-full", done ? "bg-primary" : "bg-sunken")} />
            <span className={cn("line-clamp-2 break-words text-xs font-semibold leading-tight", i === current ? "text-ink" : done ? "text-ink-2" : "text-ink-3")}>
              {t(s)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export interface TimelineEvent {
  id: string;
  status: BookingStatus;
  note: string | null;
  createdAt: Date;
}

/**
 * Vertical timeline from StatusEvents. Future steps of the normal flow are
 * shown greyed so the farmer can see what comes next.
 */
export function StatusTimeline({ events, status, compact }: { events: TimelineEvent[]; status: BookingStatus; compact?: boolean }) {
  const t = useTranslations("status");
  const locale = useLocale();
  const sorted = [...events].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const upcoming = status === "CANCELLED" || status === "NO_SHOW" ? [] : FLOW.slice(FLOW.indexOf(status) + 1);

  const noteText = (note: string | null) => {
    if (!note) return null;
    if (note.startsWith("rescheduled:")) return t("rescheduled", { when: note.slice("rescheduled:".length) });
    if (note.startsWith("revised:v")) return t("revised", { version: note.slice("revised:v".length) });
    return note;
  };

  return (
    <ol className="relative" aria-label={t("timeline")}>
      {sorted.map((e, i) => {
        const Icon = STATUS_ICON[e.status];
        const last = i === sorted.length - 1 && upcoming.length === 0;
        const bad = e.status === "CANCELLED" || e.status === "NO_SHOW";
        return (
          <li key={e.id} className={cn("relative flex gap-3", compact ? "pb-3" : "pb-4", last && "pb-0")}>
            {!last && <span aria-hidden className="absolute left-[13px] top-7 h-[calc(100%-24px)] w-0.5 bg-primary/40" />}
            <span className={cn("relative z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-full", bad ? "bg-low-bg text-low" : "bg-primary text-primary-fg")}>
              {bad ? <Icon className="size-3.5" aria-hidden /> : <Check className="size-3.5" aria-hidden strokeWidth={3} />}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm font-semibold text-ink">{t(e.status)}</p>
              <p className="tnum text-xs text-ink-2">{formatDateTime(e.createdAt, locale)}</p>
              {noteText(e.note) && <p className="mt-0.5 text-sm text-ink-2">{noteText(e.note)}</p>}
            </div>
          </li>
        );
      })}
      {upcoming.map((s, i) => (
        <li key={s} className={cn("relative flex gap-3", i === upcoming.length - 1 ? "pb-0" : compact ? "pb-3" : "pb-4")}>
          {i < upcoming.length - 1 && <span aria-hidden className="absolute left-[13px] top-7 h-[calc(100%-24px)] w-0.5 border-l-2 border-dashed border-border-strong" />}
          <span className="relative z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-border-strong bg-surface" aria-hidden />
          <div className="pt-0.5">
            <p className="text-sm font-semibold text-ink-3">{t(s)}</p>
            <p className="text-xs text-ink-3">{t("pending")}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
