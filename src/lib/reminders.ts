import { prisma } from "@/lib/db";
import { notify } from "@/lib/notify";
import { addDays, istDate } from "@/lib/time";

/** Sends one "your slot is tomorrow" reminder (in-app + SMS) per booking. Safe to run repeatedly. */
export async function sendTomorrowReminders(now: Date = new Date()) {
  const tomorrow = addDays(istDate(now), 1);
  const due = await prisma.booking.findMany({
    where: { status: "BOOKED", reminderSentAt: null, slot: { date: tomorrow, isBlocked: false } },
    include: { slot: { include: { lab: true } } },
  });
  let sent = 0;
  for (const b of due) {
    // Claim first so two overlapping cron runs can't double-send.
    const claimed = await prisma.booking.updateMany({ where: { id: b.id, reminderSentAt: null }, data: { reminderSentAt: now } });
    if (claimed.count !== 1) continue;
    await notify(b.farmerId, "reminder", { code: b.code, lab: b.slot.lab.name, date: b.slot.date, time: b.slot.startTime }, `/app/bookings?highlight=${b.id}`);
    sent++;
  }
  return { date: tomorrow, due: due.length, sent };
}
