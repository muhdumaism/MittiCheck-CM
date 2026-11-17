"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Ban, CalendarPlus, ChevronLeft, ChevronRight, Lock, LockOpen, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useErrorText } from "@/components/use-action-error";
import { addDays } from "@/lib/time";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { createSlotsFromTemplate, deleteSlot, setDayBlocked, setSlotBlocked, updateCapacity } from "./actions";

interface SlotRow {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
  isBlocked: boolean;
  everBooked: boolean;
  past: boolean;
}

export function SlotsCalendar({ labs, labId, canSwitchLab, week, today, slots }: { labs: { id: string; name: string }[]; labId: string; canSwitchLab: boolean; week: string; today: string; slots: SlotRow[] }) {
  const t = useTranslations("admin.slots");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const errText = useErrorText();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<SlotRow | null>(null);
  const [templateOpen, setTemplateOpen] = useState(false);

  const go = (params: { lab?: string; week?: string }) => {
    const p = new URLSearchParams({ lab: params.lab ?? labId, week: params.week ?? week });
    start(() => router.push(`${pathname}?${p.toString()}`));
  };

  const run = (fn: () => Promise<{ ok: boolean; error?: string; values?: Record<string, string | number> }>, success: string) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast.error(errText(res.error, res.values));
      else {
        toast.success(success);
        router.refresh();
      }
    });

  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {canSwitchLab && (
          <div>
            <label htmlFor="slot-lab" className="sr-only">
              {t("lab")}
            </label>
            <Select id="slot-lab" value={labId} onChange={(e) => go({ lab: e.target.value })} className="h-10 text-sm">
              {labs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div className="flex items-center gap-1">
          <Button size="icon-sm" variant="secondary" onClick={() => go({ week: addDays(week, -7) })} aria-label={t("prevWeek")}>
            <ChevronLeft aria-hidden />
          </Button>
          <Button size="sm" variant="secondary" onClick={() => go({ week: today })}>
            {t("thisWeek")}
          </Button>
          <Button size="icon-sm" variant="secondary" onClick={() => go({ week: addDays(week, 7) })} aria-label={t("nextWeek")}>
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <span className="tnum text-sm font-semibold text-ink">
          {formatDate(week, locale, { day: "numeric", month: "short" })} – {formatDate(addDays(week, 6), locale, { day: "numeric", month: "short", year: "numeric" })}
        </span>
        <Button size="sm" className="ml-auto" onClick={() => setTemplateOpen(true)}>
          <CalendarPlus aria-hidden /> {t("bulkCreate")}
        </Button>
      </div>

      <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7", pending && "opacity-60")}>
        {days.map((d) => {
          const daySlots = slots.filter((s) => s.date === d);
          const allBlocked = daySlots.length > 0 && daySlots.every((s) => s.isBlocked);
          const isPast = d < today;
          return (
            <section key={d} aria-labelledby={`day-${d}`} className={cn("flex min-w-0 flex-col rounded-[10px] border bg-surface", d === today ? "border-primary" : "border-border", allBlocked && "bg-sunken")}>
              <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
                <h2 id={`day-${d}`} className="text-sm font-semibold text-ink">
                  {formatDate(d, locale, { weekday: "short", day: "numeric", month: "short" })}
                </h2>
                {daySlots.length > 0 && !isPast && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-9 px-2 text-xs"
                    onClick={() => run(() => setDayBlocked(labId, d, !allBlocked), allBlocked ? t("dayOpened") : t("dayBlocked"))}
                  >
                    {allBlocked ? <LockOpen aria-hidden /> : <Ban aria-hidden />}
                    {allBlocked ? t("openDay") : t("holiday")}
                  </Button>
                )}
              </div>
              <ul className="flex flex-1 flex-col gap-2 p-2">
                {daySlots.length === 0 && <li className="px-1 py-3 text-xs text-ink-2">{t("noSlots")}</li>}
                {daySlots.map((s) => {
                  const pct = Math.min(100, Math.round((s.bookedCount / s.capacity) * 100));
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setEditing(s)}
                        disabled={s.past}
                        className={cn(
                          "flex w-full flex-col gap-1.5 rounded-[8px] border px-2.5 py-2 text-left transition-colors",
                          s.isBlocked ? "border-dashed border-border-strong bg-sunken" : "border-border hover:border-primary",
                          s.past && "cursor-default opacity-60",
                        )}
                        aria-label={`${formatTime(s.startTime, locale)}–${formatTime(s.endTime, locale)}, ${t("bookedOf", { booked: s.bookedCount, capacity: s.capacity })}${s.isBlocked ? `, ${t("blocked")}` : ""}`}
                      >
                        <span className="flex items-center justify-between gap-1">
                          <span className="tnum text-xs font-semibold text-ink">
                            {formatTime(s.startTime, locale)} – {formatTime(s.endTime, locale)}
                          </span>
                          {s.isBlocked && <Lock className="size-3.5 text-ink-2" aria-hidden />}
                        </span>
                        <span className="h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden>
                          <span className={cn("block h-full rounded-full", pct >= 100 ? "bg-low" : pct >= 75 ? "bg-medium" : "bg-primary")} style={{ width: `${pct}%` }} />
                        </span>
                        <span className="tnum text-xs text-ink-2">{s.isBlocked ? t("blocked") : t("bookedOf", { booked: s.bookedCount, capacity: s.capacity })}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && (
          <DialogContent title={t("editSlot")} description={`${formatDate(editing.date, locale, { weekday: "long", day: "numeric", month: "long" })}, ${formatTime(editing.startTime, locale)} – ${formatTime(editing.endTime, locale)}`}>
            <EditSlot
              slot={editing}
              pending={pending}
              onCapacity={(cap) => run(() => updateCapacity(editing.id, cap), t("capacitySaved"))}
              onBlock={() => {
                run(() => setSlotBlocked(editing.id, !editing.isBlocked), editing.isBlocked ? t("slotOpened") : t("slotBlocked"));
                setEditing(null);
              }}
              onDelete={() => {
                run(() => deleteSlot(editing.id), t("slotDeleted"));
                setEditing(null);
              }}
              labels={{ capacity: t("capacity"), save: tc("save"), block: editing.isBlocked ? t("unblockSlot") : t("blockSlot"), del: t("deleteSlot"), cantDelete: t("cantDelete"), bookedNote: t("bookedOf", { booked: editing.bookedCount, capacity: editing.capacity }), minNote: t("minCapacity", { booked: editing.bookedCount }), blockWarn: t("blockWarn", { count: editing.bookedCount }) }}
            />
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={templateOpen} onOpenChange={setTemplateOpen}>
        {templateOpen && (
          <DialogContent title={t("bulkCreate")} description={t("bulkHint")}>
            <TemplateForm
              labId={labId}
              defaultStart={week < today ? today : week}
              onDone={(created, skipped) => {
                toast.success(t("created", { created, skipped }));
                setTemplateOpen(false);
                router.refresh();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function EditSlot({
  slot,
  pending,
  onCapacity,
  onBlock,
  onDelete,
  labels,
}: {
  slot: SlotRow;
  pending: boolean;
  onCapacity: (n: number) => void;
  onBlock: () => void;
  onDelete: () => void;
  labels: Record<string, string>;
}) {
  const [cap, setCap] = useState(slot.capacity);
  return (
    <div className="flex flex-col gap-5">
      <p className="tnum text-sm text-ink-2">{labels.bookedNote}</p>
      <div>
        <label htmlFor="cap" className="mb-1.5 block text-sm font-semibold text-ink">
          {labels.capacity}
        </label>
        <div className="flex items-center gap-2">
          <Button size="icon" variant="secondary" onClick={() => setCap((c) => Math.max(slot.bookedCount, 1, c - 1))} aria-label="−1">
            <Minus aria-hidden />
          </Button>
          <Input id="cap" inputMode="numeric" value={cap} onChange={(e) => setCap(Number(e.target.value.replace(/\D/g, "")) || 0)} className="tnum w-24 text-center text-lg font-bold" aria-describedby="cap-desc" />
          <Button size="icon" variant="secondary" onClick={() => setCap((c) => Math.min(200, c + 1))} aria-label="+1">
            <Plus aria-hidden />
          </Button>
          <Button onClick={() => onCapacity(cap)} loading={pending} disabled={cap === slot.capacity}>
            {labels.save}
          </Button>
        </div>
        <p id="cap-desc" className="mt-1.5 text-xs text-ink-2">
          {labels.minNote}
        </p>
      </div>
      <div className="flex flex-col gap-2 border-t border-border pt-4">
        {!slot.isBlocked && slot.bookedCount > 0 && <p className="text-xs text-medium">{labels.blockWarn}</p>}
        <Button variant="secondary" onClick={onBlock}>
          {slot.isBlocked ? <LockOpen aria-hidden /> : <Lock aria-hidden />} {labels.block}
        </Button>
        <Button variant="danger-outline" onClick={onDelete} disabled={slot.everBooked}>
          <Trash2 aria-hidden /> {labels.del}
        </Button>
        {slot.everBooked && <p className="text-xs text-ink-2">{labels.cantDelete}</p>}
      </div>
    </div>
  );
}

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];

function TemplateForm({ labId, defaultStart, onDone }: { labId: string; defaultStart: string; onDone: (created: number, skipped: number) => void }) {
  const t = useTranslations("admin.slots");
  const tf = useTranslations("errors.fields");
  const locale = useLocale();
  const errText = useErrorText();
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [sessions, setSessions] = useState([
    { start: "10:00", end: "13:00" },
    { start: "14:00", end: "17:00" },
  ]);
  const [capacity, setCapacity] = useState(8);
  const [startDate, setStartDate] = useState(defaultStart);
  const [weeks, setWeeks] = useState(4);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  // 2026-11-15 is a Sunday, so adding d (0 = Sunday … 6 = Saturday) gives a date with that weekday for localized names.
  const dayName = (d: number) => formatDate(addDays("2026-11-15", d), locale, { weekday: "short" });

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await createSlotsFromTemplate({ labId, weekdays: days, sessions, capacity, startDate, weeks });
          if (!res.ok) {
            setErrors(res.fieldErrors ?? {});
            toast.error(errText(res.error));
            return;
          }
          onDone(res.data.created, res.data.skipped);
        });
      }}
    >
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">{t("days")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map((d) => {
            const on = days.includes(d);
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                onClick={() => setDays((s) => (on ? s.filter((x) => x !== d) : [...s, d]))}
                className={cn("inline-flex h-11 min-w-12 items-center justify-center rounded-[8px] border px-2 text-sm font-semibold", on ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface text-ink-2")}
              >
                {dayName(d)}
              </button>
            );
          })}
        </div>
        {errors.weekdays && <p className="mt-1 text-sm text-low">{tf(errors.weekdays)}</p>}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-ink">{t("sessions")}</legend>
        {sessions.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <label className="sr-only" htmlFor={`s-start-${i}`}>
              {t("start")}
            </label>
            <Input id={`s-start-${i}`} type="time" value={s.start} onChange={(e) => setSessions((xs) => xs.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))} className="h-11 w-32 text-sm" />
            <span aria-hidden>–</span>
            <label className="sr-only" htmlFor={`s-end-${i}`}>
              {t("end")}
            </label>
            <Input id={`s-end-${i}`} type="time" value={s.end} onChange={(e) => setSessions((xs) => xs.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)))} className="h-11 w-32 text-sm" />
            <Button type="button" size="icon-sm" variant="ghost" onClick={() => setSessions((xs) => xs.filter((_, j) => j !== i))} aria-label={t("removeSession")} disabled={sessions.length === 1}>
              <Trash2 aria-hidden />
            </Button>
          </div>
        ))}
        <Button type="button" size="sm" variant="ghost" className="self-start" onClick={() => setSessions((xs) => [...xs, { start: "09:00", end: "12:00" }])}>
          <Plus aria-hidden /> {t("addSession")}
        </Button>
        {errors.sessions && <p className="text-sm text-low">{tf(errors.sessions)}</p>}
      </fieldset>
      <div className="grid grid-cols-3 gap-3">
        <Field label={t("capacity")} htmlFor="tpl-cap" error={errors.capacity && tf(errors.capacity)}>
          <Input id="tpl-cap" inputMode="numeric" value={capacity} onChange={(e) => setCapacity(Number(e.target.value.replace(/\D/g, "")) || 0)} className="tnum" />
        </Field>
        <Field label={t("startDate")} htmlFor="tpl-start">
          <Input id="tpl-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="text-sm" />
        </Field>
        <Field label={t("weeks")} htmlFor="tpl-weeks" error={errors.weeks && tf(errors.weeks)}>
          <Input id="tpl-weeks" inputMode="numeric" value={weeks} onChange={(e) => setWeeks(Number(e.target.value.replace(/\D/g, "")) || 0)} className="tnum" />
        </Field>
      </div>
      <Button type="submit" size="lg" loading={pending}>
        <CalendarPlus aria-hidden /> {t("createSlots")}
      </Button>
    </form>
  );
}
