"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { SlotPicker, type LabOption, type SlotValue } from "@/components/booking/slot-picker";
import { FarmForm } from "@/components/farmer/farm-form";
import { useErrorText } from "@/components/use-action-error";
import { CROP_KEYS } from "@/config/crops";
import { cn, formatDate, formatINR, formatTime } from "@/lib/utils";
import { createBookingAction } from "@/app/app/actions";

interface FarmOption {
  id: string;
  label: string;
  village: string;
  areaAcres: number;
  surveyNumber: string | null;
  irrigation: string;
  lastCrop: string | null;
}
interface TestOption {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  descriptionHi: string;
  price: number;
  turnaroundDays: number;
  parameters: string[];
}

interface Draft {
  step: number;
  farmId: string;
  testTypeId: string;
  slot: SlotValue;
  plannedCrop: string;
  notes: string;
}

const STEP_KEYS = ["farm", "test", "slot", "review"] as const;
const EMPTY: Draft = { step: 1, farmId: "", testTypeId: "", slot: { labId: "", date: "", slotId: "" }, plannedCrop: "", notes: "" };

export function BookingWizard({ userId, defaultVillage, farms: initialFarms, tests, labs }: { userId: string; defaultVillage: string; farms: FarmOption[]; tests: TestOption[]; labs: LabOption[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const errText = useErrorText();
  const storageKey = `mc-book-${userId}`;
  const [farms, setFarms] = useState(initialFarms);
  const [draft, setDraft] = useState<Draft>({ ...EMPTY, slot: { ...EMPTY.slot, labId: labs[0]?.id ?? "" } });
  const [restored, setRestored] = useState(false);
  const [addingFarm, setAddingFarm] = useState(initialFarms.length === 0);
  const [showErrors, setShowErrors] = useState(false);
  const [slotKey, setSlotKey] = useState(0);
  const [pending, start] = useTransition();

  // Restore the wizard after a refresh, and sync the step with browser history so the phone's back button goes to the previous step.
  useEffect(() => {
    let next = { ...draft };
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as Draft;
        next = {
          ...next,
          ...saved,
          farmId: initialFarms.some((f) => f.id === saved.farmId) ? saved.farmId : "",
          testTypeId: tests.some((x) => x.id === saved.testTypeId) ? saved.testTypeId : "",
          slot: labs.some((l) => l.id === saved.slot?.labId) ? saved.slot : next.slot,
        };
        if (saved.farmId || saved.testTypeId) toast(t("book.draftRestored"));
      }
    } catch {
      /* storage unavailable: start fresh */
    }
    const urlStep = Number(new URLSearchParams(window.location.search).get("step"));
    if (urlStep >= 1 && urlStep <= 4) next.step = urlStep;
    next.step = Math.min(next.step, firstIncomplete(next));
    setDraft(next);
    window.history.replaceState(null, "", `?step=${next.step}`);
    setRestored(true);
    const onPop = () => {
      const s = Number(new URLSearchParams(window.location.search).get("step")) || 1;
      setDraft((d) => ({ ...d, step: Math.min(s, firstIncomplete(d)) }));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      /* ignore */
    }
  }, [draft, restored, storageKey]);

  const farm = farms.find((f) => f.id === draft.farmId);
  const test = tests.find((x) => x.id === draft.testTypeId);
  const lab = labs.find((l) => l.id === draft.slot.labId);
  const testName = (x: TestOption) => (locale === "hi" ? x.nameHi : x.name);

  const stepValid = useMemo(
    () => ({ 1: !!draft.farmId, 2: !!draft.testTypeId, 3: !!draft.slot.slotId, 4: !!draft.plannedCrop }) as Record<number, boolean>,
    [draft],
  );

  const goTo = useCallback((step: number) => {
    setShowErrors(false);
    setDraft((d) => ({ ...d, step }));
    window.history.pushState(null, "", `?step=${step}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const next = () => {
    if (!stepValid[draft.step]) {
      setShowErrors(true);
      return;
    }
    if (draft.step < 4) goTo(draft.step + 1);
    else confirm();
  };

  const back = () => {
    if (draft.step > 1) window.history.back();
  };

  const confirm = () =>
    start(async () => {
      const res = await createBookingAction({ farmId: draft.farmId, testTypeId: draft.testTypeId, slotId: draft.slot.slotId, plannedCrop: draft.plannedCrop, notes: draft.notes });
      if (!res.ok) {
        toast.error(errText(res.error));
        if (res.error.startsWith("booking.SLOT_")) {
          setDraft((d) => ({ ...d, slot: { ...d.slot, slotId: "" } }));
          setSlotKey((k) => k + 1);
          goTo(3);
        }
        return;
      }
      try {
        localStorage.removeItem(storageKey);
      } catch {
        /* ignore */
      }
      router.push(`/app/book/success/${res.data.id}`);
    });

  const stepTitle = t(`book.${STEP_KEYS[draft.step - 1] === "farm" ? "farmTitle" : STEP_KEYS[draft.step - 1] === "test" ? "testTitle" : STEP_KEYS[draft.step - 1] === "slot" ? "slotTitle" : "reviewTitle"}`);
  const errorFor: Record<number, string> = { 1: t("errors.fields.farm"), 2: t("errors.fields.testType"), 3: t("errors.fields.slot"), 4: t("errors.fields.crop") };

  const summary = (
    <dl className="grid gap-3 text-sm">
      {[
        { k: 1, label: t("book.steps.farm"), value: farm ? `${farm.label} · ${farm.village}` : null },
        { k: 2, label: t("book.steps.test"), value: test ? testName(test) : null },
        {
          k: 3,
          label: t("book.steps.slot"),
          value: draft.slot.slotId && lab ? `${formatDate(draft.slot.date, locale, { weekday: "short", day: "numeric", month: "short" })}, ${formatTime(draft.slot.startTime ?? "", locale)} · ${lab.name}` : null,
        },
        { k: 4, label: t("bookings.crop"), value: draft.plannedCrop ? t(`crops.${draft.plannedCrop}`) : null },
      ].map((row) => (
        <div key={row.k} className="flex items-start justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
          <div className="min-w-0">
            <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{row.label}</dt>
            <dd className={cn("mt-0.5", row.value ? "font-semibold text-ink" : "text-ink-3")}>{row.value ?? "—"}</dd>
          </div>
          {row.value && row.k < draft.step && (
            <button type="button" onClick={() => goTo(row.k)} className="inline-flex min-h-10 shrink-0 items-center text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">
              {t("book.change")}
            </button>
          )}
        </div>
      ))}
    </dl>
  );

  return (
    <div className="pb-20 md:pb-0">
      <div className="mb-5">
        <p className="text-sm font-semibold text-accent">{t("book.stepOf", { step: draft.step, total: 4 })}</p>
        <h1 className="mt-1 text-xl font-bold text-ink sm:text-2xl">{stepTitle}</h1>
        <ol className="mt-4 grid grid-cols-4 gap-1.5" aria-label={t("book.title")}>
          {STEP_KEYS.map((k, i) => (
            <li key={k} aria-current={i + 1 === draft.step ? "step" : undefined} className="flex min-w-0 flex-col gap-1.5">
              <span className={cn("h-1.5 rounded-full transition-colors duration-200", i + 1 <= draft.step ? "bg-primary" : "bg-sunken")} />
              <span className={cn("line-clamp-2 break-words text-xs font-semibold leading-tight", i + 1 === draft.step ? "text-ink" : "text-ink-3")}>{t(`book.steps.${k}`)}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {showErrors && !stepValid[draft.step] && (
            <p role="alert" className="mb-4 rounded-[8px] border border-low/30 bg-low-bg px-4 py-3 text-sm font-semibold text-low">
              {errorFor[draft.step]}
            </p>
          )}

          {draft.step === 1 && (
            <div className="flex flex-col gap-4">
              <p className="text-ink-2">{t("book.farmHint")}</p>
              {farms.length > 0 && (
                <div role="radiogroup" aria-label={t("book.chooseFarm")} className="grid gap-2 sm:grid-cols-2">
                  {farms.map((f) => {
                    const selected = f.id === draft.farmId;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setDraft((d) => ({ ...d, farmId: f.id }))}
                        className={cn(
                          "flex min-h-[72px] items-start justify-between gap-3 rounded-[10px] border px-4 py-3 text-left transition-colors duration-150",
                          selected ? "border-primary bg-primary-tint" : "border-border bg-surface hover:border-border-strong",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block font-semibold text-ink">{f.label}</span>
                          <span className="block text-sm text-ink-2">
                            {f.village} · <span className="tnum">{t("common.acres", { value: f.areaAcres })}</span>
                            {f.surveyNumber ? ` · ${f.surveyNumber}` : ""}
                          </span>
                          <span className="block text-sm text-ink-2">{t(`irrigation.${f.irrigation}`)}</span>
                        </span>
                        <span className={cn("mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border-2", selected ? "border-primary bg-primary text-primary-fg" : "border-border-strong")}>
                          {selected && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              {addingFarm ? (
                <div className="rounded-[10px] border border-border bg-surface p-4 sm:p-5">
                  <h2 className="mb-4 text-base font-semibold text-ink">{farms.length ? t("book.addFarm") : t("book.noFarms")}</h2>
                  <FarmForm
                    idPrefix="wizard-farm"
                    defaultVillage={defaultVillage}
                    onCancel={farms.length ? () => setAddingFarm(false) : undefined}
                    onSaved={({ id, label, values }) => {
                      setFarms((fs) => [...fs, { id, label, village: values.village, areaAcres: Number(values.areaAcres), surveyNumber: values.surveyNumber || null, irrigation: values.irrigation, lastCrop: values.lastCrop || null }]);
                      setDraft((d) => ({ ...d, farmId: id }));
                      setAddingFarm(false);
                      router.refresh();
                    }}
                  />
                </div>
              ) : (
                <Button variant="secondary" className="self-start" onClick={() => setAddingFarm(true)}>
                  <Plus aria-hidden /> {t("book.addFarm")}
                </Button>
              )}
            </div>
          )}

          {draft.step === 2 && (
            <div className="flex flex-col gap-4">
              <p className="text-ink-2">{t("book.testHint")}</p>
              <div role="radiogroup" aria-label={t("book.chooseTest")} className="grid gap-2">
                {tests.map((x) => {
                  const selected = x.id === draft.testTypeId;
                  return (
                    <button
                      key={x.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setDraft((d) => ({ ...d, testTypeId: x.id }))}
                      className={cn(
                        "flex flex-col gap-2 rounded-[10px] border px-4 py-4 text-left transition-colors duration-150",
                        selected ? "border-primary bg-primary-tint" : "border-border bg-surface hover:border-border-strong",
                      )}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="font-semibold text-ink">{testName(x)}</span>
                        <span className="tnum shrink-0 text-base font-bold text-ink">{formatINR(x.price, locale)}</span>
                      </span>
                      <span className="text-sm text-ink-2">{locale === "hi" && x.descriptionHi ? x.descriptionHi : x.description}</span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="font-semibold text-primary-ink">{t("landing.turnaround", { count: x.turnaroundDays })}</span>
                        <span className="text-ink-2">
                          {t("book.covers")}: {x.parameters.map((p) => t(`params.short.${p}`)).join(", ")}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {draft.step === 3 && <SlotPicker key={slotKey} labs={labs} value={draft.slot} onChange={(slot) => setDraft((d) => ({ ...d, slot }))} />}

          {draft.step === 4 && (
            <div className="flex flex-col gap-6">
              <div className="rounded-[10px] border border-border bg-surface p-4 lg:hidden">{summary}</div>
              <fieldset>
                <legend className="text-sm font-semibold text-ink">{t("book.plannedCrop")}</legend>
                <p className="mb-2 text-sm text-ink-2">{t("book.plannedCropHint")}</p>
                <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CROP_KEYS.map((c) => {
                    const selected = draft.plannedCrop === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setDraft((d) => ({ ...d, plannedCrop: c }))}
                        className={cn(
                          "flex min-h-12 items-center justify-between gap-2 rounded-[8px] border px-3 text-left text-base font-semibold transition-colors duration-150",
                          selected ? "border-primary bg-primary-tint text-primary-ink" : "border-border bg-surface text-ink hover:border-border-strong",
                        )}
                      >
                        {t(`crops.${c}`)}
                        {selected && <Check className="size-4" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="notes" className="text-sm font-semibold text-ink">
                  {t("book.notes")} <span className="font-normal text-ink-3">{t("common.optional")}</span>
                </label>
                <Textarea id="notes" maxLength={300} placeholder={t("book.notesPlaceholder")} value={draft.notes} onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))} />
              </div>
              {test && (
                <div className="flex items-center justify-between rounded-[10px] border border-border bg-sunken px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">{t("book.price")}</p>
                    <p className="text-sm text-ink-2">{t("book.payAtLab")}</p>
                  </div>
                  <p className="tnum text-xl font-bold text-ink">{formatINR(test.price, locale)}</p>
                </div>
              )}
            </div>
          )}

          {/* Desktop actions */}
          <div className="mt-8 hidden items-center justify-between gap-3 md:flex">
            <Button variant="ghost" onClick={back} disabled={draft.step === 1 || pending}>
              <ArrowLeft aria-hidden /> {t("common.back")}
            </Button>
            <Button size="lg" onClick={next} loading={pending}>
              {draft.step === 4 ? t("book.confirm") : t("common.next")} {draft.step < 4 && <ArrowRight aria-hidden />}
            </Button>
          </div>
        </div>

        {/* Sticky summary (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-[10px] border border-border bg-surface p-5">
            <h2 className="mb-4 text-base font-semibold text-ink">{t("book.summary")}</h2>
            {summary}
            {test && (
              <div className="mt-4 flex items-baseline justify-between border-t border-border pt-4">
                <span className="text-sm font-semibold text-ink-2">{t("book.price")}</span>
                <span className="tnum text-lg font-bold text-ink">{formatINR(test.price, locale)}</span>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Sticky bottom bar (mobile), above the tab bar */}
      <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-sm md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <Button variant="secondary" size="icon" onClick={back} disabled={draft.step === 1 || pending} aria-label={t("common.back")}>
            <ArrowLeft aria-hidden />
          </Button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-ink-2">{t("book.stepOf", { step: draft.step, total: 4 })}</p>
            <p className="tnum truncate text-sm font-bold text-ink">{test ? formatINR(test.price, locale) : t(`book.steps.${STEP_KEYS[draft.step - 1]}`)}</p>
          </div>
          <Button size="lg" onClick={next} loading={pending} className="min-w-[140px]">
            {draft.step === 4 ? t("book.confirm") : t("common.next")}
          </Button>
        </div>
      </div>
    </div>
  );
}

function firstIncomplete(d: Draft): number {
  if (!d.farmId) return 1;
  if (!d.testTypeId) return 2;
  if (!d.slot?.slotId) return 3;
  return 4;
}
