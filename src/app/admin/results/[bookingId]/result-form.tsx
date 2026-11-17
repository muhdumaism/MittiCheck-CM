"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowRight, Eye, FileCheck2, Save, TriangleAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { RatingPill } from "@/components/soil/rating-pill";
import { ResultsTable } from "@/components/soil/results-table";
import { RecommendationsView } from "@/components/soil/recommendations-view";
import { useErrorText } from "@/components/use-action-error";
import { isPlausible, rateAll, rateParameter, toneFor, type ParamKey, type SoilRanges, type SoilValues } from "@/lib/soil/ratings";
import { buildRecommendations } from "@/lib/soil/recommendations";
import { formatDateTime } from "@/lib/utils";
import { publishAction, saveDraftAction } from "@/app/admin/workflow-actions";

interface Props {
  bookingId: string;
  params: ParamKey[];
  ranges: SoilRanges;
  initialValues: Record<string, string>;
  initialRemarks: string;
  plannedCrop: string;
  header: { code: string; sampleCode: string; farmer: string; farm: string; test: string; collected: string; lab: string };
  published: { version: number; reportId: string } | null;
  draftSavedAt: string | null;
}

/** Keyboard-first entry: Tab/Enter moves on, Ctrl+S saves a draft, Ctrl+Enter opens the preview. */
export function ResultEntryForm({ bookingId, params, ranges, initialValues, initialRemarks, plannedCrop, header, published, draftSavedAt }: Props) {
  const t = useTranslations();
  const ta = useTranslations("admin.results");
  const locale = useLocale();
  const router = useRouter();
  const errText = useErrorText();
  const [values, setValues] = useState<Record<string, string>>(initialValues);
  const [remarks, setRemarks] = useState(initialRemarks);
  const [savedAt, setSavedAt] = useState<string | null>(draftSavedAt);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [done, setDone] = useState<{ reportId: string; version: number; nextId: string | null } | null>(null);
  const [pending, start] = useTransition();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  const numeric = useMemo(() => {
    const out: SoilValues = {};
    for (const k of params) {
      const raw = values[k]?.trim().replace(",", ".");
      if (raw) {
        const n = Number(raw);
        if (Number.isFinite(n)) out[k] = n;
      }
    }
    return out;
  }, [values, params]);

  const filled = Object.keys(numeric).length;
  const ratings = useMemo(() => rateAll(numeric, ranges), [numeric, ranges]);
  const recs = useMemo(() => buildRecommendations(ratings, plannedCrop), [ratings, plannedCrop]);

  const payload = useCallback(() => ({ bookingId, values: numeric as Record<string, unknown>, remarks }), [bookingId, numeric, remarks]);

  const saveDraft = useCallback(() => {
    if (filled === 0) {
      toast.error(errText("noValues"));
      return;
    }
    start(async () => {
      const res = await saveDraftAction(payload());
      if (!res.ok) {
        toast.error(errText(res.error));
        return;
      }
      setSavedAt(res.data.savedAt);
      setDirty(false);
      toast.success(ta("draftSaved"));
      router.refresh();
    });
  }, [filled, payload, errText, ta, router]);

  const publish = () =>
    start(async () => {
      const res = await publishAction(payload());
      if (!res.ok) {
        toast.error(errText(res.error));
        return;
      }
      setPreview(false);
      setDirty(false);
      setDone(res.data);
      toast.success(ta("published", { version: res.data.version }));
    });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveDraft();
      } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        if (filled > 0) setPreview(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saveDraft, filled]);

  // Warn before leaving with unsaved values.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  if (done) {
    return (
      <div className="max-w-xl rounded-[10px] border border-ok/30 bg-ok-bg/60 p-6">
        <FileCheck2 className="size-8 text-ok" aria-hidden />
        <h1 className="mt-3 text-xl font-bold text-ink">{ta("publishedTitle", { code: header.code })}</h1>
        <p className="mt-1 text-ink-2">{ta("publishedBody")}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {done.nextId ? (
            <Link href={`/admin/results/${done.nextId}`} className={buttonVariants({ size: "lg" })} autoFocus>
              {ta("nextSample")} <ArrowRight aria-hidden />
            </Link>
          ) : (
            <Link href="/admin/results" className={buttonVariants({ size: "lg" })}>
              {ta("queueDone")}
            </Link>
          )}
          <a href={`/api/reports/${done.reportId}/pdf`} className={buttonVariants({ size: "lg", variant: "secondary" })}>
            PDF v{done.version}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <div className="mb-5">
          <p className="tnum text-sm font-semibold text-accent">
            {header.sampleCode} · {header.code}
          </p>
          <h1 className="text-xl font-bold text-ink sm:text-2xl">{ta("entryTitle")}</h1>
          <p className="text-ink-2">
            {header.farmer} · {header.farm} · {header.test}
          </p>
        </div>

        {published && (
          <p className="mb-4 rounded-[8px] border border-medium/30 bg-medium-bg px-4 py-3 text-sm text-ink">{ta("revisionNote", { version: published.version, next: published.version + 1 })}</p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (filled > 0) setPreview(true);
          }}
          noValidate
        >
          <div className="overflow-hidden rounded-[10px] border border-border bg-surface">
            <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 border-b border-border bg-sunken px-4 py-2 text-xs font-semibold uppercase tracking-wide text-ink-2 sm:grid">
              <span>{t("reports.parameter")}</span>
              <span>{t("reports.value")}</span>
              <span>{t("reports.rating")}</span>
            </div>
            <ul className="divide-y divide-border">
              {params.map((k, i) => {
                const v = numeric[k];
                const raw = values[k] ?? "";
                const invalid = raw.trim() !== "" && v === undefined;
                const implausible = v !== undefined && !isPlausible(k, v, ranges);
                const rating = v !== undefined ? rateParameter(k, v, ranges) : null;
                const id = `val-${k}`;
                return (
                  <li key={k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 px-4 py-2.5 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
                    <label htmlFor={id} className="text-sm font-semibold text-ink">
                      {t(`params.${k}`)}
                      <span className="block text-xs font-normal text-ink-2">
                        {t("reports.normal")}: {ranges[k].normal} {ranges[k].unit}
                      </span>
                    </label>
                    <div className="relative">
                      <Input
                        id={id}
                        ref={(el) => {
                          inputs.current[i] = el;
                        }}
                        inputMode="decimal"
                        autoComplete="off"
                        autoFocus={i === 0}
                        value={raw}
                        aria-invalid={invalid || implausible || undefined}
                        aria-describedby={invalid || implausible ? `${id}-warn` : undefined}
                        onChange={(e) => {
                          setValues((s) => ({ ...s, [k]: e.target.value }));
                          setDirty(true);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
                            e.preventDefault();
                            (inputs.current[i + 1] ?? document.getElementById("remarks"))?.focus();
                          }
                        }}
                        className="tnum h-11 pr-16 text-right text-base font-semibold"
                      />
                      {ranges[k].unit && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink-2">{ranges[k].unit}</span>}
                    </div>
                    <div className="col-span-2 flex min-h-7 flex-wrap items-center gap-2 sm:col-span-1" aria-live="polite">
                      {rating && <RatingPill rating={rating} tone={toneFor(k, rating, ranges)} size="sm" />}
                      {(invalid || implausible) && (
                        <span id={`${id}-warn`} className="inline-flex items-center gap-1 text-xs font-semibold text-medium">
                          <TriangleAlert className="size-3.5" aria-hidden />
                          {invalid ? t("errors.fields.number") : ta("implausible", { min: ranges[k].plausible[0], max: ranges[k].plausible[1] })}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-4 flex flex-col gap-1.5">
            <label htmlFor="remarks" className="text-sm font-semibold text-ink">
              {t("reports.remarks")} <span className="font-normal text-ink-3">{t("common.optional")}</span>
            </label>
            <Textarea
              id="remarks"
              value={remarks}
              maxLength={500}
              onChange={(e) => {
                setRemarks(e.target.value);
                setDirty(true);
              }}
              className="text-sm"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" onClick={saveDraft} loading={pending}>
              <Save aria-hidden /> {ta("saveDraft")}
            </Button>
            <Button type="submit" disabled={filled === 0}>
              <Eye aria-hidden /> {ta("preview")}
            </Button>
            <span className="text-xs text-ink-2" aria-live="polite">
              {savedAt ? ta("savedAt", { time: formatDateTime(new Date(savedAt), locale) }) : ta("notSaved")}
              {dirty && ` · ${ta("unsaved")}`}
            </span>
          </div>
          <p className="mt-3 text-xs text-ink-2">{ta("shortcuts")}</p>
        </form>
      </div>

      <aside className="hidden xl:block">
        <div className="sticky top-24 flex flex-col gap-3 rounded-[10px] border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-ink">{ta("summary")}</h2>
          <p className="tnum text-sm text-ink-2">{ta("filled", { filled, total: params.length })}</p>
          <dl className="grid gap-1.5 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-2">{t("reports.lab")}</dt>
              <dd className="text-right text-ink">{header.lab}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-2">{t("reports.collected")}</dt>
              <dd className="tnum text-right text-ink">{header.collected}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-2">{t("bookings.crop")}</dt>
              <dd className="text-right text-ink">{t(`crops.${plannedCrop}`)}</dd>
            </div>
          </dl>
        </div>
      </aside>

      <Dialog open={preview} onOpenChange={setPreview}>
        {preview && (
          <DialogContent variant="drawer" title={ta("previewTitle")} description={`${header.code} · ${header.farmer}`}>
            <div className="flex flex-col gap-5">
              <ResultsTable values={numeric} params={params} ranges={ranges} />
              <RecommendationsView recs={recs} crop={plannedCrop} />
              {remarks && (
                <p className="text-sm text-ink-2">
                  <span className="font-semibold text-ink">{t("reports.remarks")}:</span> {remarks}
                </p>
              )}
              {filled < params.length && <p className="rounded-[8px] border border-medium/30 bg-medium-bg px-4 py-3 text-sm text-ink">{ta("missingValues", { count: params.length - filled })}</p>}
              <div className="sticky bottom-0 -mx-5 flex flex-col-reverse gap-2 border-t border-border bg-surface px-5 pt-4 sm:flex-row sm:justify-end">
                <Button variant="secondary" onClick={() => setPreview(false)}>
                  {ta("backToEdit")}
                </Button>
                <Button onClick={publish} loading={pending} autoFocus>
                  <FileCheck2 aria-hidden /> {published ? ta("publishRevision", { version: published.version + 1 }) : ta("publish")}
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
