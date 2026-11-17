import "server-only";
import type { BookingStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { addDays, istDate, istInstant } from "@/lib/time";
import { BOOKING_STATUSES } from "@/lib/queries/admin-bookings";

const DAY = 86_400_000;

function delta(curr: number, prev: number) {
  return { curr, prev, pct: prev === 0 ? (curr === 0 ? 0 : null) : Math.round(((curr - prev) / prev) * 100) };
}

export async function getDashboard(labId: string | null, now = new Date()) {
  const today = istDate(now);
  const lab = (extra: Prisma.BookingWhereInput = {}): Prisma.BookingWhereInput => ({ ...(labId ? { slot: { labId } } : {}), ...extra });
  const weekAgo = new Date(now.getTime() - 7 * DAY);
  const twoWeeksAgo = new Date(now.getTime() - 14 * DAY);
  const monthStart = istInstant(`${today.slice(0, 7)}-01`, "00:00");
  const thirtyAgo = addDays(today, -29);

  const eventsBetween = (status: BookingStatus, from: Date, to: Date) =>
    prisma.statusEvent.count({ where: { status, createdAt: { gte: from, lt: to }, note: { not: { startsWith: "revised" } }, booking: lab() } });

  const [
    todayCount,
    lastWeekSameDay,
    samplesPending,
    reportsPending,
    sc7,
    sc14,
    it7,
    it14,
    publishedMonth,
    pub7,
    pub14,
    recentReports,
    statusGroups,
    perDay,
    schedule,
    districtReports,
  ] = await Promise.all([
    prisma.booking.count({ where: lab({ slot: { ...(labId ? { labId } : {}), date: today }, status: { not: "CANCELLED" } }) }),
    prisma.booking.count({ where: lab({ slot: { ...(labId ? { labId } : {}), date: addDays(today, -7) }, status: { not: "CANCELLED" } }) }),
    prisma.booking.count({ where: lab({ status: "SAMPLE_COLLECTED" }) }),
    prisma.booking.count({ where: lab({ status: "IN_TESTING" }) }),
    eventsBetween("SAMPLE_COLLECTED", weekAgo, now),
    eventsBetween("SAMPLE_COLLECTED", twoWeeksAgo, weekAgo),
    eventsBetween("IN_TESTING", weekAgo, now),
    eventsBetween("IN_TESTING", twoWeeksAgo, weekAgo),
    prisma.report.count({ where: { version: 1, publishedAt: { gte: monthStart }, booking: lab() } }),
    prisma.report.count({ where: { version: 1, publishedAt: { gte: weekAgo }, booking: lab() } }),
    prisma.report.count({ where: { version: 1, publishedAt: { gte: twoWeeksAgo, lt: weekAgo }, booking: lab() } }),
    prisma.report.findMany({
      where: { version: 1, publishedAt: { gte: new Date(now.getTime() - 30 * DAY) }, booking: lab() },
      select: { publishedAt: true, booking: { select: { sample: { select: { collectedAt: true } } } } },
    }),
    prisma.booking.groupBy({ by: ["status"], where: lab(), _count: true }),
    prisma.booking.findMany({ where: lab({ createdAt: { gte: istInstant(thirtyAgo, "00:00") } }), select: { createdAt: true } }),
    prisma.booking.findMany({
      where: lab({ slot: { ...(labId ? { labId } : {}), date: today } }),
      include: { farmer: { select: { name: true, phone: true } }, testType: { select: { name: true, nameHi: true } }, slot: { select: { startTime: true, lab: { select: { code: true } } } } },
      orderBy: [{ slot: { startTime: "asc" } }, { code: "asc" }],
    }),
    prisma.report.findMany({
      where: { isCurrent: true, publishedAt: { not: null }, booking: lab() },
      select: { ratings: true, booking: { select: { farmer: { select: { district: true } } } } },
    }),
  ]);

  const tat = (from: Date, to: Date) => {
    const xs = recentReports.filter((r) => r.publishedAt! >= from && r.publishedAt! < to && r.booking.sample).map((r) => (r.publishedAt!.getTime() - r.booking.sample!.collectedAt.getTime()) / DAY);
    return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
  };
  const tatAll = tat(new Date(0), now);
  const tat7 = tat(weekAgo, now);
  const tat14 = tat(twoWeeksAgo, weekAgo);

  const days: { date: string; count: number }[] = [];
  for (let i = 0; i < 30; i++) days.push({ date: addDays(thirtyAgo, i), count: 0 });
  for (const b of perDay) {
    const d = days.find((x) => x.date === istDate(b.createdAt));
    if (d) d.count++;
  }

  const statusCounts = BOOKING_STATUSES.map((s) => ({ status: s, count: statusGroups.find((g) => g.status === s)?._count ?? 0 }));

  // District nutrient deficiency: share of tested farms rated Low/Deficient per nutrient.
  const nutrients = [
    { key: "n", bad: ["low"] },
    { key: "p", bad: ["low"] },
    { key: "k", bad: ["low"] },
    { key: "oc", bad: ["low"] },
    { key: "zn", bad: ["deficient"] },
    { key: "s", bad: ["deficient"] },
  ];
  const byDistrict = new Map<string, { total: Record<string, number>; bad: Record<string, number>; reports: number }>();
  for (const r of districtReports) {
    const district = r.booking.farmer.district ?? "—";
    const entry = byDistrict.get(district) ?? { total: {}, bad: {}, reports: 0 };
    entry.reports++;
    const ratings = r.ratings as Record<string, string>;
    for (const n of nutrients) {
      if (!ratings[n.key]) continue;
      entry.total[n.key] = (entry.total[n.key] ?? 0) + 1;
      if (n.bad.includes(ratings[n.key])) entry.bad[n.key] = (entry.bad[n.key] ?? 0) + 1;
    }
    byDistrict.set(district, entry);
  }
  const deficiency = [...byDistrict.entries()]
    .map(([district, e]) => ({
      district,
      reports: e.reports,
      values: Object.fromEntries(nutrients.map((n) => [n.key, e.total[n.key] ? Math.round(((e.bad[n.key] ?? 0) / e.total[n.key]) * 100) : null])) as Record<string, number | null>,
    }))
    .sort((a, b) => b.reports - a.reports);

  return {
    kpis: {
      today: delta(todayCount, lastWeekSameDay),
      samplesPending: { value: samplesPending, ...delta(sc7, sc14) },
      reportsPending: { value: reportsPending, ...delta(it7, it14) },
      publishedMonth: { value: publishedMonth, ...delta(pub7, pub14) },
      turnaround: { value: tatAll, curr: tat7, prev: tat14 },
    },
    days,
    statusCounts,
    deficiency,
    nutrients: nutrients.map((n) => n.key),
    schedule: schedule.map((b) => ({ id: b.id, code: b.code, status: b.status, time: b.slot.startTime, lab: b.slot.lab.code, farmer: b.farmer.name, phone: b.farmer.phone, test: b.testType.name, testHi: b.testType.nameHi })),
  };
}
