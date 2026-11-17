"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarX2 } from "lucide-react";
import type { DayAvailability } from "@/lib/slots";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatDate, formatTime } from "@/lib/utils";

export interface LabOption {
  id: string;
  name: string;
  address: string;
  district: string;
  phone: string;
}

export interface SlotValue {
  labId: string;
  date: string;
  slotId: string;
  startTime?: string;
  endTime?: string;
}

/** Lab → date strip (seats left per day, full/closed days disabled) → time chips (seats left). */
export function SlotPicker({ labs, value, onChange, excludeSlotId, hideLabs }: { labs: LabOption[]; value: SlotValue; onChange: (v: SlotValue) => void; excludeSlotId?: string; hideLabs?: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [error, setError] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const labId = value.labId || labs[0]?.id;

  const load = useCallback(async (id: string) => {
    setDays(null);
    setError(false);
    try {
      const res = await fetch(`/api/slots?labId=${encodeURIComponent(id)}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const json = (await res.json()) as { days: DayAvailability[] };
      setDays(json.days);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    if (labId) void load(labId);
  }, [labId, load]);

  // Keep the chosen date chip in view after a refresh/restore.
  useEffect(() => {
    if (!days || !value.date) return;
    stripRef.current?.querySelector<HTMLElement>(`[data-date="${value.date}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [days, value.date]);

  const selectedDay = days?.find((d) => d.date === value.date);
  const anyOpen = days?.some((d) => !d.closed && d.seats > 0);

  return (
    <div className="flex flex-col gap-6">
      {!hideLabs && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">{t("book.lab")}</legend>
          <div className="grid gap-2">
            {labs.map((lab) => {
              const selected = lab.id === labId;
              return (
                <label
                  key={lab.id}
                  className={cn(
                    "flex min-h-14 cursor-pointer items-start gap-3 rounded-[10px] border px-4 py-3 transition-colors duration-150",
                    selected ? "border-primary bg-primary-tint" : "border-border bg-surface hover:border-border-strong",
                  )}
                >
                  <input type="radio" name="lab" className="mt-1 size-5 accent-[var(--primary)]" checked={selected} onChange={() => onChange({ labId: lab.id, date: "", slotId: "" })} />
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{lab.name}</span>
                    <span className="block text-sm text-ink-2">{lab.address}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div>
        <h3 id="date-strip-label" className="mb-2 text-sm font-semibold text-ink">
          {t("book.date")}
        </h3>
        {error ? (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-[10px] border border-low/30 bg-low-bg px-4 py-4">
            <p className="text-sm text-ink">{t("errors.unexpected")}</p>
            <Button variant="secondary" size="sm" onClick={() => labId && load(labId)}>
              {t("common.retry")}
            </Button>
          </div>
        ) : !days ? (
          <div className="flex gap-2 overflow-hidden" aria-busy="true" aria-label={t("common.loading")}>
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[76px] w-[68px] shrink-0 rounded-[10px]" />
            ))}
          </div>
        ) : !anyOpen ? (
          <div className="flex items-start gap-3 rounded-[10px] border border-dashed border-border-strong px-4 py-5">
            <CalendarX2 className="mt-0.5 size-5 shrink-0 text-ink-2" aria-hidden />
            <div>
              <p className="font-semibold text-ink">{t("book.noSlots")}</p>
              <p className="text-sm text-ink-2">{t("book.noSlotsBody")}</p>
            </div>
          </div>
        ) : (
          <div ref={stripRef} role="radiogroup" aria-labelledby="date-strip-label" className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            {days.map((d) => {
              const disabled = d.closed || d.seats === 0;
              const selected = d.date === value.date;
              return (
                <button
                  key={d.date}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-date={d.date}
                  disabled={disabled}
                  onClick={() => onChange({ labId, date: d.date, slotId: "" })}
                  className={cn(
                    "relative flex h-[76px] w-[68px] shrink-0 snap-start flex-col items-center justify-center rounded-[10px] border text-center transition-colors duration-150",
                    selected ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface text-ink hover:border-border-strong",
                    disabled && "cursor-not-allowed border-dashed bg-sunken text-ink-3 hover:border-border",
                  )}
                >
                  <span className="text-xs font-semibold uppercase">{formatDate(d.date, locale, { weekday: "short" })}</span>
                  <span className="tnum text-lg font-bold leading-tight">{formatDate(d.date, locale, { day: "numeric" })}</span>
                  <span aria-hidden className={cn("tnum text-[11px] font-semibold leading-tight", selected ? "text-primary-fg" : disabled ? "text-ink-3" : "text-primary-ink")}>
                    {d.closed ? t("book.closed") : d.seats === 0 ? t("book.full") : d.seats}
                  </span>
                  <span className="sr-only">{d.closed ? t("book.closed") : t("common.seatsLeft", { count: d.seats })}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <h3 id="time-grid-label" className="mb-2 text-sm font-semibold text-ink">
          {t("book.time")}
        </h3>
        {!selectedDay ? (
          <p className="text-sm text-ink-2">{t("book.pickDateFirst")}</p>
        ) : (
          <div role="radiogroup" aria-labelledby="time-grid-label" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {selectedDay.slots.map((s) => {
              const isCurrent = s.id === excludeSlotId;
              const disabled = s.blocked || s.seats === 0 || isCurrent;
              const selected = s.id === value.slotId;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-slot-id={s.id}
                  disabled={disabled}
                  onClick={() => onChange({ labId, date: selectedDay.date, slotId: s.id, startTime: s.startTime, endTime: s.endTime })}
                  className={cn(
                    "flex min-h-[60px] flex-col items-start justify-center rounded-[10px] border px-3 py-2 text-left transition-colors duration-150",
                    selected ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface text-ink hover:border-border-strong",
                    disabled && "cursor-not-allowed border-dashed bg-sunken text-ink-3 hover:border-border",
                  )}
                >
                  <span className="tnum text-sm font-bold">
                    {formatTime(s.startTime, locale)} – {formatTime(s.endTime, locale)}
                  </span>
                  <span className={cn("text-xs font-semibold", selected ? "text-primary-fg" : disabled ? "text-ink-3" : "text-primary-ink")}>
                    {s.blocked ? t("book.closed") : t("common.seatsLeft", { count: s.seats })}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
