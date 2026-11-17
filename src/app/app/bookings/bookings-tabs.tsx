"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import type { BookingStatus, PaymentStatus } from "@prisma/client";
import { CalendarClock, CalendarPlus, CheckCircle2, FileText, FlaskConical, Phone, X } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { StatusBadge, StatusTimeline } from "@/components/booking/status";
import { SlotPicker, type LabOption, type SlotValue } from "@/components/booking/slot-picker";
import { useErrorText } from "@/components/use-action-error";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { cancelBookingAction, rescheduleBookingAction } from "@/app/app/actions";

export interface FarmerBooking {
  id: string;
  code: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  plannedCrop: string;
  farmLabel: string;
  testName: string;
  testNameHi: string;
  lab: LabOption;
  slot: { id: string; date: string; startTime: string; endTime: string; startsAt: string };
  canChange: boolean;
  reportId: string | null;
  events: { id: string; status: BookingStatus; note: string | null; createdAt: string }[];
}

const TAB_STATUSES: Record<string, BookingStatus[]> = {
  upcoming: ["BOOKED"],
  inProgress: ["SAMPLE_COLLECTED", "IN_TESTING"],
  completed: ["REPORT_READY", "CANCELLED", "NO_SHOW"],
};

export function BookingsTabs({ items, highlight, initialTab, labs }: { items: FarmerBooking[]; highlight?: string; initialTab?: string; labs: LabOption[] }) {
  const t = useTranslations("bookings");
  const highlighted = items.find((i) => i.id === highlight);
  const startTab = initialTab && initialTab in TAB_STATUSES ? initialTab : highlighted ? Object.keys(TAB_STATUSES).find((k) => TAB_STATUSES[k].includes(highlighted.status))! : "upcoming";
  const [tab, setTab] = useState(startTab);
  const [cancelFor, setCancelFor] = useState<FarmerBooking | null>(null);
  const [moveFor, setMoveFor] = useState<FarmerBooking | null>(null);

  useEffect(() => {
    if (highlight) document.getElementById(`booking-${highlight}`)?.scrollIntoView({ block: "center" });
  }, [highlight]);

  const groups = useMemo(() => Object.fromEntries(Object.entries(TAB_STATUSES).map(([k, s]) => [k, items.filter((i) => s.includes(i.status))])), [items]);

  const empty = {
    upcoming: { icon: CalendarPlus, title: t("emptyUpcoming"), body: t("emptyUpcomingBody"), action: true },
    inProgress: { icon: FlaskConical, title: t("emptyInProgress"), body: t("emptyInProgressBody"), action: false },
    completed: { icon: CheckCircle2, title: t("emptyCompleted"), body: t("emptyCompletedBody"), action: false },
  } as const;

  return (
    <>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label={t("title")}>
          {Object.keys(TAB_STATUSES).map((k) => (
            <TabsTrigger key={k} value={k}>
              {t(`tabs.${k}`)}
              <span className="tnum rounded-full bg-sunken px-2 text-xs text-ink-2">{groups[k].length}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        {Object.keys(TAB_STATUSES).map((k) => (
          <TabsContent key={k} value={k} className="mt-5 outline-none">
            {groups[k].length === 0 ? (
              <EmptyStateFor kind={k as keyof typeof empty} cfg={empty[k as keyof typeof empty]} />
            ) : (
              <ul className="flex flex-col gap-4">
                {groups[k].map((b) => (
                  <BookingCard key={b.id} b={b} highlighted={b.id === highlight} onCancel={() => setCancelFor(b)} onMove={() => setMoveFor(b)} />
                ))}
              </ul>
            )}
          </TabsContent>
        ))}
      </Tabs>
      <CancelSheet booking={cancelFor} onClose={() => setCancelFor(null)} />
      <RescheduleSheet booking={moveFor} labs={labs} onClose={() => setMoveFor(null)} />
    </>
  );
}

function EmptyStateFor({ cfg }: { kind: string; cfg: { icon: typeof CalendarPlus; title: string; body: string; action: boolean } }) {
  const t = useTranslations("home");
  return <EmptyState icon={cfg.icon} title={cfg.title} body={cfg.body} action={cfg.action ? { label: t("bookNew"), href: "/app/book" } : undefined} />;
}

function BookingCard({ b, highlighted, onCancel, onMove }: { b: FarmerBooking; highlighted: boolean; onCancel: () => void; onMove: () => void }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <li id={`booking-${b.id}`} className={cn("scroll-mt-24 rounded-[10px] border bg-surface", highlighted ? "border-primary ring-2 ring-primary/20" : "border-border")}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="tnum text-base font-bold text-ink">{formatDate(b.slot.date, locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</p>
          <p className="tnum text-sm text-ink-2">
            {formatTime(b.slot.startTime, locale)} – {formatTime(b.slot.endTime, locale)} · {b.lab.name}
          </p>
        </div>
        <StatusBadge status={b.status} />
      </div>
      <div className="grid gap-5 px-4 py-4 sm:grid-cols-[1fr_1fr] sm:px-5">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{t("bookings.code")}</dt>
            <dd className="tnum font-semibold text-ink">{b.code}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{t("bookings.field")}</dt>
            <dd className="text-ink">{b.farmLabel}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{t("bookings.test")}</dt>
            <dd className="text-ink">{locale === "hi" ? b.testNameHi : b.testName}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{t("bookings.crop")}</dt>
            <dd className="text-ink">{t(`crops.${b.plannedCrop}`)}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{t("book.price")}</dt>
            <dd className="text-ink">{t(`payment.${b.paymentStatus}`)}</dd>
          </div>
        </dl>
        <StatusTimeline status={b.status} events={b.events.map((e) => ({ ...e, createdAt: new Date(e.createdAt) }))} compact />
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3 sm:px-5">
        {b.reportId && (
          <Link href={`/app/reports/${b.reportId}`} className={buttonVariants({ variant: "primary" })}>
            <FileText aria-hidden /> {t("bookings.openReport")}
          </Link>
        )}
        {b.status === "BOOKED" && b.canChange && (
          <>
            <Button variant="secondary" onClick={onMove}>
              <CalendarClock aria-hidden /> {t("bookings.reschedule")}
            </Button>
            <Button variant="danger-outline" onClick={onCancel}>
              <X aria-hidden /> {t("bookings.cancel")}
            </Button>
          </>
        )}
        {b.status === "BOOKED" && !b.canChange && <p className="w-full text-sm text-ink-2">{t("bookings.cutoffPassed")}</p>}
        {(b.status === "BOOKED" || b.status === "SAMPLE_COLLECTED" || b.status === "IN_TESTING") && (
          <a href={`tel:${b.lab.phone}`} className={buttonVariants({ variant: "ghost" })}>
            <Phone aria-hidden /> {t("bookings.callLab")}
          </a>
        )}
      </div>
    </li>
  );
}

function CancelSheet({ booking, onClose }: { booking: FarmerBooking | null; onClose: () => void }) {
  const t = useTranslations("bookings");
  const locale = useLocale();
  const router = useRouter();
  const errText = useErrorText();
  const [pending, start] = useTransition();
  return (
    <Dialog open={!!booking} onOpenChange={(o) => !o && onClose()}>
      {booking && (
        <DialogContent title={t("cancelTitle")}>
          <p className="text-ink-2">{t("cancelBody", { when: `${formatDate(booking.slot.date, locale, { weekday: "short", day: "numeric", month: "short" })}, ${formatTime(booking.slot.startTime, locale)}`, lab: booking.lab.name })}</p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" size="lg" onClick={onClose}>
              {t("keep")}
            </Button>
            <Button
              variant="danger"
              size="lg"
              loading={pending}
              onClick={() =>
                start(async () => {
                  const res = await cancelBookingAction(booking.id);
                  if (!res.ok) {
                    toast.error(errText(res.error));
                    return;
                  }
                  toast.success(t("cancelled"));
                  onClose();
                  router.refresh();
                })
              }
            >
              {t("cancelConfirm")}
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

function RescheduleSheet({ booking, labs, onClose }: { booking: FarmerBooking | null; labs: LabOption[]; onClose: () => void }) {
  const t = useTranslations("bookings");
  const router = useRouter();
  const errText = useErrorText();
  const [pending, start] = useTransition();
  const [value, setValue] = useState<SlotValue>({ labId: "", date: "", slotId: "" });
  const [key, setKey] = useState(0);

  useEffect(() => {
    if (booking) setValue({ labId: booking.lab.id, date: "", slotId: "" });
  }, [booking]);

  return (
    <Dialog open={!!booking} onOpenChange={(o) => !o && onClose()}>
      {booking && (
        <DialogContent title={t("rescheduleTitle")} description={booking.code}>
          <SlotPicker key={key} labs={labs} value={value} onChange={setValue} excludeSlotId={booking.slot.id} />
          <div className="sticky bottom-0 -mx-5 mt-6 flex flex-col-reverse gap-2 border-t border-border bg-surface px-5 pt-4 sm:flex-row sm:justify-end">
            <Button variant="secondary" size="lg" onClick={onClose}>
              {t("keep")}
            </Button>
            <Button
              size="lg"
              disabled={!value.slotId}
              loading={pending}
              onClick={() =>
                start(async () => {
                  const res = await rescheduleBookingAction(booking.id, value.slotId);
                  if (!res.ok) {
                    toast.error(errText(res.error));
                    setKey((k) => k + 1);
                    return;
                  }
                  toast.success(t("rescheduled"));
                  onClose();
                  router.refresh();
                })
              }
            >
              {t("rescheduleConfirm")}
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
