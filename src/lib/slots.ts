import { prisma } from "@/lib/db";
import { addDays, istDate } from "@/lib/time";

export interface SlotChip {
  id: string;
  startTime: string;
  endTime: string;
  seats: number;
  blocked: boolean;
}

export interface DayAvailability {
  date: string;
  seats: number;
  closed: boolean;
  slots: SlotChip[];
}

/** Availability for one lab over the next `days` days (IST), for the booking date strip and time grid. */
export async function getLabAvailability(labId: string, days = 21, now: Date = new Date()): Promise<DayAvailability[]> {
  const today = istDate(now);
  const slots = await prisma.slot.findMany({
    where: { labId, date: { gte: today, lte: addDays(today, days) }, lab: { isActive: true } },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });
  const byDate = new Map<string, SlotChip[]>();
  for (const s of slots) {
    const past = s.startsAt.getTime() <= now.getTime();
    const chip: SlotChip = { id: s.id, startTime: s.startTime, endTime: s.endTime, seats: past ? 0 : Math.max(0, s.capacity - s.bookedCount), blocked: s.isBlocked || past };
    byDate.set(s.date, [...(byDate.get(s.date) ?? []), chip]);
  }
  const out: DayAvailability[] = [];
  for (let i = 0; i <= days; i++) {
    const date = addDays(today, i);
    const list = byDate.get(date) ?? [];
    const open = list.filter((s) => !s.blocked);
    out.push({ date, slots: list, closed: open.length === 0, seats: open.reduce((n, s) => n + s.seats, 0) });
  }
  return out;
}
