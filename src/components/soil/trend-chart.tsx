"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SoilRanges } from "@/lib/soil/ratings";
import { cn } from "@/lib/utils";

export interface TrendPoint {
  label: string;
  values: Record<string, number | undefined>;
}

/** One parameter at a time (they have very different scales), with the normal band shaded and a data table for screen readers. */
export function TrendChart({ points, params, ranges }: { points: TrendPoint[]; params: string[]; ranges: SoilRanges }) {
  const t = useTranslations();
  const available = params.filter((p) => points.filter((pt) => typeof pt.values[p] === "number").length >= 2);
  const [param, setParam] = useState(available.includes("n") ? "n" : available[0]);
  if (!param) return null;
  const range = ranges[param as keyof SoilRanges];
  const okBand = range.bands.find((b) => b.tone === "ok");
  const okIdx = range.bands.indexOf(okBand!);
  const bandLo = okIdx > 0 ? range.bands[okIdx - 1].max : range.gauge[0];
  const bandHi = okBand?.max ?? range.gauge[1];
  const data = points.map((p) => ({ label: p.label, value: p.values[param] }));
  const vals = data.map((d) => d.value).filter((v): v is number => typeof v === "number");
  const yMin = Math.min(range.gauge[0], ...vals);
  const yMax = Math.max(range.gauge[1], ...vals);

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label={t("reports.parameter")} className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {available.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={p === param}
            onClick={() => setParam(p)}
            className={cn(
              "inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-full border px-3.5 text-sm font-semibold transition-colors duration-150",
              p === param ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface text-ink-2 hover:text-ink",
            )}
          >
            {t(`params.short.${p}`)}
          </button>
        ))}
      </div>
      <div className="h-56 w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart accessibilityLayer={false} data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            {okBand && <ReferenceArea y1={bandLo ?? yMin} y2={Math.min(bandHi ?? yMax, yMax)} fill="var(--ok-bg)" fillOpacity={0.8} />}
            <XAxis dataKey="label" tick={{ fill: "var(--ink-2)", fontSize: 12 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
            <YAxis domain={[Math.floor(yMin), Math.ceil(yMax)]} tick={{ fill: "var(--ink-2)", fontSize: 12 }} tickLine={false} axisLine={false} width={48} />
            <Tooltip
              contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--ink)", fontSize: 13 }}
              formatter={(v) => [`${v} ${range.unit}`, t(`params.${param}`)]}
            />
            <Line type="monotone" dataKey="value" stroke="var(--primary-ink)" strokeWidth={2.5} dot={{ r: 5, fill: "var(--primary-ink)" }} activeDot={{ r: 6 }} isAnimationActive={false} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="inline-flex min-h-10 cursor-pointer items-center font-semibold text-primary-ink">{t("reports.trendTable")}</summary>
        <div className="relative mt-2 overflow-x-auto">
          <table className="tnum w-full min-w-[420px] text-left text-sm">
            <thead className="text-xs uppercase text-ink-2">
              <tr>
                <th scope="col" className="py-2 pr-3">{t("bookings.when")}</th>
                {available.map((p) => (
                  <th key={p} scope="col" className="py-2 pr-3 text-right">{t(`params.short.${p}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {points.map((pt) => (
                <tr key={pt.label}>
                  <th scope="row" className="py-2 pr-3 font-semibold text-ink">{pt.label}</th>
                  {available.map((p) => (
                    <td key={p} className="py-2 pr-3 text-right text-ink">{pt.values[p] ?? "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
