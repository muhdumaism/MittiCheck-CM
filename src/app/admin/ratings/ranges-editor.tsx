"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RatingPill } from "@/components/soil/rating-pill";
import { useErrorText } from "@/components/use-action-error";
import { PARAMETER_KEYS, type SoilRanges } from "@/config/soil-ranges";
import { resetRangesAction, saveRangesAction } from "../manage-actions";

/** Edit the band thresholds for each parameter. A value equal to a threshold falls in the band shown for "inclusive" thresholds (≤), else the next band. */
export function RangesEditor({ ranges, customised }: { ranges: SoilRanges; customised: boolean }) {
  const t = useTranslations();
  const ta = useTranslations("admin.ratings");
  const router = useRouter();
  const errText = useErrorText();
  const [pending, start] = useTransition();
  const [state, setState] = useState(() =>
    Object.fromEntries(PARAMETER_KEYS.map((k) => [k, { normal: ranges[k].normal, maxes: ranges[k].bands.slice(0, -1).map((b) => String(b.max)) }])),
  );

  const save = () =>
    start(async () => {
      const payload = Object.fromEntries(Object.entries(state).map(([k, v]) => [k, { normal: v.normal, maxes: v.maxes.map((m) => Number(m)) }]));
      const res = await saveRangesAction(payload);
      if (!res.ok) toast.error(errText(res.error, res.values ? { param: t(`params.${res.values.param}`) } : undefined));
      else {
        toast.success(ta("saved"));
        router.refresh();
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y divide-border overflow-hidden rounded-[10px] border border-border bg-surface">
        {PARAMETER_KEYS.map((k) => {
          const r = ranges[k];
          return (
            <li key={k} className="grid gap-3 px-4 py-4 lg:grid-cols-[200px_minmax(0,1fr)]">
              <div>
                <p className="font-semibold text-ink">{t(`params.${k}`)}</p>
                <p className="text-xs text-ink-2">{r.unit || "—"}</p>
              </div>
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {r.bands.map((b, i) => (
                    <span key={b.rating} className="flex items-center gap-2">
                      <RatingPill rating={b.rating} tone={b.tone} size="sm" />
                      {i < r.bands.length - 1 && (
                        <span className="flex items-center gap-1 text-xs text-ink-2">
                          <span aria-hidden>{b.inclusive ? "≤" : "<"}</span>
                          <label className="sr-only" htmlFor={`r-${k}-${i}`}>
                            {ta("threshold", { from: t(`ratings.${b.rating}`), to: t(`ratings.${r.bands[i + 1].rating}`) })}
                          </label>
                          <Input
                            id={`r-${k}-${i}`}
                            inputMode="decimal"
                            value={state[k].maxes[i]}
                            onChange={(e) => setState((s) => ({ ...s, [k]: { ...s[k], maxes: s[k].maxes.map((m, j) => (j === i ? e.target.value : m)) } }))}
                            className="tnum h-10 w-24 text-right text-sm"
                          />
                        </span>
                      )}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor={`n-${k}`} className="text-xs font-semibold text-ink-2">
                    {t("reports.normal")}
                  </label>
                  <Input id={`n-${k}`} value={state[k].normal} onChange={(e) => setState((s) => ({ ...s, [k]: { ...s[k], normal: e.target.value } }))} className="h-10 w-40 text-sm" maxLength={40} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button onClick={save} loading={pending}>
          <Save aria-hidden /> {ta("save")}
        </Button>
        {customised && (
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await resetRangesAction();
                toast.success(ta("reset"));
                router.refresh();
                window.location.reload();
              })
            }
          >
            <RotateCcw aria-hidden /> {ta("resetDefaults")}
          </Button>
        )}
      </div>
      <p className="text-xs text-ink-2">{ta("note")}</p>
    </div>
  );
}
