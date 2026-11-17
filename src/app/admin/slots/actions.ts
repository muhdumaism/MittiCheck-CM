"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, assertLabAccess } from "@/lib/auth/session";
import { runAction, UserFacingError, type ActionResult } from "@/lib/action";
import { slotTemplateSchema } from "@/lib/validation/schemas";
import { addDays, istInstant, weekday, isValidDate } from "@/lib/time";
import { audit } from "@/lib/audit";

/** Creates slots from a weekly template. Existing slots (same lab/date/start) are left untouched. */
export async function createSlotsFromTemplate(input: z.input<typeof slotTemplateSchema>): Promise<ActionResult<{ created: number; skipped: number }>> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const data = slotTemplateSchema.parse(input);
    assertLabAccess(user, data.labId);
    const existing = await prisma.slot.findMany({
      where: { labId: data.labId, date: { gte: data.startDate, lte: addDays(data.startDate, data.weeks * 7) } },
      select: { date: true, startTime: true },
    });
    const taken = new Set(existing.map((s) => `${s.date}|${s.startTime}`));
    const rows = [];
    let skipped = 0;
    for (let d = 0; d < data.weeks * 7; d++) {
      const date = addDays(data.startDate, d);
      if (!data.weekdays.includes(weekday(date))) continue;
      for (const s of data.sessions) {
        if (taken.has(`${date}|${s.start}`)) {
          skipped++;
          continue;
        }
        rows.push({ labId: data.labId, date, startTime: s.start, endTime: s.end, startsAt: istInstant(date, s.start), capacity: data.capacity });
      }
    }
    if (rows.length) await prisma.slot.createMany({ data: rows });
    await audit(user.id, "slots.bulkCreate", "Lab", data.labId, { created: rows.length, skipped, from: data.startDate, weeks: data.weeks });
    revalidatePath("/admin/slots");
    return { created: rows.length, skipped };
  });
}

async function loadSlot(slotId: string) {
  const slot = await prisma.slot.findUnique({ where: { id: slotId } });
  if (!slot) throw new UserFacingError("unexpected");
  return slot;
}

export async function setSlotBlocked(slotId: string, blocked: boolean): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const slot = await loadSlot(slotId);
    assertLabAccess(user, slot.labId);
    await prisma.slot.update({ where: { id: slot.id }, data: { isBlocked: blocked } });
    await audit(user.id, blocked ? "slot.block" : "slot.unblock", "Slot", slot.id, { date: slot.date, time: slot.startTime });
    revalidatePath("/admin/slots");
    return undefined;
  });
}

/** Holiday: block or unblock every slot of a lab on one date. */
export async function setDayBlocked(labId: string, date: string, blocked: boolean): Promise<ActionResult<{ count: number }>> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    assertLabAccess(user, labId);
    if (!isValidDate(date)) throw new UserFacingError("validation");
    const res = await prisma.slot.updateMany({ where: { labId, date }, data: { isBlocked: blocked } });
    await audit(user.id, blocked ? "day.block" : "day.unblock", "Lab", labId, { date, slots: res.count });
    revalidatePath("/admin/slots");
    return { count: res.count };
  });
}

/** Capacity can't go below seats already booked (checked atomically). */
export async function updateCapacity(slotId: string, capacity: number): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const cap = z.coerce.number().int().min(1, "capacity").max(200, "capacity").parse(capacity);
    const slot = await loadSlot(slotId);
    assertLabAccess(user, slot.labId);
    const res = await prisma.slot.updateMany({ where: { id: slot.id, bookedCount: { lte: cap } }, data: { capacity: cap } });
    if (res.count !== 1) {
      const fresh = await loadSlot(slotId);
      throw new UserFacingError("capacityBelowBooked", { booked: fresh.bookedCount });
    }
    await audit(user.id, "slot.capacity", "Slot", slot.id, { from: slot.capacity, to: cap });
    revalidatePath("/admin/slots");
    return undefined;
  });
}

/** Only slots that never had a booking (any status) can be deleted. */
export async function deleteSlot(slotId: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const slot = await loadSlot(slotId);
    assertLabAccess(user, slot.labId);
    const bookings = await prisma.booking.count({ where: { slotId: slot.id } });
    if (bookings > 0 || slot.bookedCount > 0) throw new UserFacingError("slotHasBookings");
    await prisma.slot.delete({ where: { id: slot.id } });
    await audit(user.id, "slot.delete", "Slot", slot.id, { date: slot.date, time: slot.startTime });
    revalidatePath("/admin/slots");
    return undefined;
  });
}
