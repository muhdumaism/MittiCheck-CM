"use client";

import { useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { BookingStatus } from "@prisma/client";

const tooltipStyle = { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--ink)", fontSize: 13 };

export function BookingsPerDayChart({ data }: { data: { label: string; count: number }[] }) {
  const t = useTranslations("admin.dashboard");
  const total = data.reduce((n, d) => n + d.count, 0);
  return (
    <figure>
      <div className="h-60 w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart accessibilityLayer={false} data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: "var(--ink-2)", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "var(--border)" }} interval="preserveStartEnd" minTickGap={24} />
            <YAxis allowDecimals={false} tick={{ fill: "var(--ink-2)", fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, t("bookings")]} />
            <Line type="monotone" dataKey="count" stroke="var(--primary-ink)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">{t("perDayCaption", { total, days: data.length })}</figcaption>
    </figure>
  );
}

const STATUS_COLOR: Record<BookingStatus, string> = {
  BOOKED: "var(--ink-3)",
  SAMPLE_COLLECTED: "var(--medium)",
  IN_TESTING: "var(--accent)",
  REPORT_READY: "var(--ok)",
  CANCELLED: "var(--border-strong)",
  NO_SHOW: "var(--low)",
};

export function StatusBarChart({ data }: { data: { status: BookingStatus; label: string; count: number }[] }) {
  return (
    <figure>
      <div className="h-60 w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart accessibilityLayer={false} data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fill: "var(--ink-2)", fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="label" width={112} tick={{ fill: "var(--ink-2)", fontSize: 12 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--sunken)" }} />
            <Bar dataKey="count" radius={[0, 4, 4, 0]} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.status} fill={STATUS_COLOR[d.status]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        <ul>
          {data.map((d) => (
            <li key={d.status}>
              {d.label}: {d.count}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
