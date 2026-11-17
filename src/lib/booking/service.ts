import { Prisma, type BookingStatus, type PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/db";
import { notify, type NotificationType } from "@/lib/notify";
import { istDate } from "@/lib/time";
import { ACTIVE_STATUSES, BookingError, MAX_ACTIVE_BOOKINGS, canFarmerChange, canTransition } from "./rules";

export interface Actor {
  id: string;
  role: "FARMER" | "STAFF" | "ADMIN";
  labId: string | null;
}

type Tx = Prisma.TransactionClient;

const TX_OPTIONS = { maxWait: 15_000, timeout: 15_000 } as const;

function isRetryable(err: unknown): boolean {
  if (err instanceof BookingError) return false;
  const code = (err as { code?: string })?.code;
  const msg = String((err as Error)?.message ?? "");
  return (
    code === "P2034" || // write conflict / deadlock
    code === "P2028" || // transaction API error (e.g. timed out waiting)
    code === "P2002" || // unique clash on generated booking/sample code
    code === "P1008" ||
    /database is locked|SQLITE_BUSY|deadlock|could not serialize/i.test(msg)
  );
}

/** Runs a transaction, retrying on contention (SQLite locks, Postgres serialization failures, code clashes). */
export async function withRetry<T>(fn: (tx: Tx) => Promise<T>, client: PrismaClient = prisma, attempts = 12): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await client.$transaction(fn, TX_OPTIONS);
    } catch (err) {
      lastErr = err;
      if (!isRetryable(err)) throw err;
      await new Promise((r) => setTimeout(r, 20 + Math.random() * 60 * (i + 1)));
    }
  }
  throw lastErr;
}

/** "SB-26-00123": year + running number for that year. */
async function nextBookingCode(tx: Tx, now: Date): Promise<string> {
  const yy = istDate(now).slice(2, 4);
  const prefix = `SB-${yy}-`;
  const last = await tx.booking.findFirst({ where: { code: { startsWith: prefix } }, orderBy: { code: "desc" }, select: { code: true } });
  const n = last ? Number(last.code.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(n).padStart(5, "0")}`;
}

/**
 * Atomically takes one seat: succeeds only if the slot is not blocked, not in
 * the past and bookedCount < capacity, all checked inside a single UPDATE.
 */
async function reserveSeat(tx: Tx, slotId: string, now: Date) {
  const slot = await tx.slot.findUnique({ where: { id: slotId }, include: { lab: { select: { isActive: true } } } });
  if (!slot || !slot.lab.isActive) throw new BookingError("SLOT_NOT_FOUND");
  if (slot.isBlocked) throw new BookingError("SLOT_BLOCKED");
  if (slot.startsAt.getTime() <= now.getTime()) throw new BookingError("SLOT_PAST");
  const res = await tx.slot.updateMany({
    where: { id: slotId, isBlocked: false, startsAt: { gt: now }, bookedCount: { lt: prisma.slot.fields.capacity } },
    data: { bookedCount: { increment: 1 } },
  });
  if (res.count !== 1) throw new BookingError("SLOT_FULL");
  return slot;
}

async function releaseSeat(tx: Tx, slotId: string) {
  await tx.slot.updateMany({ where: { id: slotId, bookedCount: { gt: 0 } }, data: { bookedCount: { decrement: 1 } } });
}

export interface CreateBookingInput {
  farmerId: string;
  farmId: string;
  slotId: string;
  testTypeId: string;
  plannedCrop: string;
  notes?: string | null;
  paymentStatus?: "PENDING" | "PAID" | "WAIVED";
}

export async function createBooking(actor: Actor, input: CreateBookingInput, opts: { now?: Date; client?: PrismaClient; skipNotify?: boolean } = {}) {
  const now = opts.now ?? new Date();
  if (actor.role === "FARMER" && actor.id !== input.farmerId) throw new BookingError("NOT_ALLOWED");

  const booking = await withRetry(async (tx) => {
    const farm = await tx.farm.findFirst({ where: { id: input.farmId, farmerId: input.farmerId } });
    if (!farm) throw new BookingError("FARM_NOT_FOUND");
    const testType = await tx.testType.findFirst({ where: { id: input.testTypeId, isActive: true } });
    if (!testType) throw new BookingError("TEST_NOT_FOUND");

    const active = await tx.booking.count({ where: { farmerId: input.farmerId, status: { in: ACTIVE_STATUSES } } });
    if (active >= MAX_ACTIVE_BOOKINGS) throw new BookingError("TOO_MANY_ACTIVE");

    const slot = await reserveSeat(tx, input.slotId, now);
    if (actor.role === "STAFF" && actor.labId !== slot.labId) throw new BookingError("NOT_ALLOWED");

    return tx.booking.create({
      data: {
        code: await nextBookingCode(tx, now),
        farmerId: input.farmerId,
        farmId: farm.id,
        slotId: slot.id,
        testTypeId: testType.id,
        plannedCrop: input.plannedCrop,
        notes: input.notes ?? null,
        paymentStatus: input.paymentStatus ?? "PENDING",
        createdById: actor.id,
        events: { create: { status: "BOOKED", changedById: actor.id } },
      },
      include: { slot: { include: { lab: true } }, testType: true },
    });
  }, opts.client);

  if (!opts.skipNotify) {
    await notify(
      booking.farmerId,
      "booking_confirmed",
      { code: booking.code, lab: booking.slot.lab.name, date: booking.slot.date, time: booking.slot.startTime },
      `/app/bookings?highlight=${booking.id}`,
    );
  }
  return booking;
}

async function loadForChange(tx: Tx, actor: Actor, bookingId: string) {
  const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { slot: { include: { lab: true } } } });
  if (!booking) throw new BookingError("NOT_FOUND");
  if (actor.role === "FARMER" && booking.farmerId !== actor.id) throw new BookingError("NOT_FOUND");
  if (actor.role === "STAFF" && booking.slot.labId !== actor.labId) throw new BookingError("NOT_ALLOWED");
  return booking;
}

export async function cancelBooking(actor: Actor, bookingId: string, note?: string, opts: { now?: Date } = {}) {
  const now = opts.now ?? new Date();
  const booking = await withRetry(async (tx) => {
    const b = await loadForChange(tx, actor, bookingId);
    if (b.status !== "BOOKED") throw new BookingError("INVALID_TRANSITION");
    if (actor.role === "FARMER" && !canFarmerChange(b.status, b.slot.startsAt, now)) throw new BookingError("CUTOFF_PASSED");
    const res = await tx.booking.updateMany({ where: { id: b.id, status: "BOOKED" }, data: { status: "CANCELLED" } });
    if (res.count !== 1) throw new BookingError("INVALID_TRANSITION");
    await releaseSeat(tx, b.slotId);
    await tx.statusEvent.create({ data: { bookingId: b.id, status: "CANCELLED", changedById: actor.id, note: note || null } });
    return b;
  });
  await notify(booking.farmerId, "booking_cancelled", { code: booking.code }, `/app/bookings?highlight=${booking.id}`);
  return booking;
}

export async function rescheduleBooking(actor: Actor, bookingId: string, newSlotId: string, opts: { now?: Date } = {}) {
  const now = opts.now ?? new Date();
  const result = await withRetry(async (tx) => {
    const b = await loadForChange(tx, actor, bookingId);
    if (b.status !== "BOOKED") throw new BookingError("INVALID_TRANSITION");
    if (actor.role === "FARMER" && !canFarmerChange(b.status, b.slot.startsAt, now)) throw new BookingError("CUTOFF_PASSED");
    if (newSlotId === b.slotId) return { booking: b, slot: b.slot };
    const slot = await reserveSeat(tx, newSlotId, now);
    if (actor.role === "STAFF" && slot.labId !== actor.labId) throw new BookingError("NOT_ALLOWED");
    await releaseSeat(tx, b.slotId);
    await tx.booking.update({ where: { id: b.id }, data: { slotId: slot.id, reminderSentAt: null } });
    const lab = await tx.lab.findUniqueOrThrow({ where: { id: slot.labId } });
    await tx.statusEvent.create({
      data: { bookingId: b.id, status: "BOOKED", changedById: actor.id, note: `rescheduled:${slot.date} ${slot.startTime} · ${lab.name}` },
    });
    return { booking: b, slot: { ...slot, lab } };
  });
  await notify(
    result.booking.farmerId,
    "booking_rescheduled",
    { code: result.booking.code, lab: result.slot.lab.name, date: result.slot.date, time: result.slot.startTime },
    `/app/bookings?highlight=${result.booking.id}`,
  );
  return result.booking;
}

const STATUS_NOTIFICATION: Partial<Record<BookingStatus, NotificationType>> = {
  SAMPLE_COLLECTED: "sample_collected",
  IN_TESTING: "in_testing",
  REPORT_READY: "report_ready",
  CANCELLED: "booking_cancelled",
  NO_SHOW: "booking_no_show",
};

/**
 * Moves a booking forward one step inside an existing transaction. Writes the
 * StatusEvent; the caller sends the notification after commit via notifyStatus().
 */
export async function applyTransition(tx: Tx, bookingId: string, from: BookingStatus, to: BookingStatus, actorId: string, note?: string | null) {
  if (!canTransition(from, to)) throw new BookingError("INVALID_TRANSITION");
  const res = await tx.booking.updateMany({ where: { id: bookingId, status: from }, data: { status: to } });
  if (res.count !== 1) throw new BookingError("INVALID_TRANSITION");
  await tx.statusEvent.create({ data: { bookingId, status: to, changedById: actorId, note: note || null } });
}

export async function notifyStatus(booking: { id: string; code: string; farmerId: string }, to: BookingStatus, extra: Record<string, string | number> = {}, link?: string) {
  const type = STATUS_NOTIFICATION[to];
  if (!type) return;
  await notify(booking.farmerId, type, { code: booking.code, ...extra }, link ?? `/app/bookings?highlight=${booking.id}`);
}

/** Generic status change for staff/admin (not used for REPORT_READY, which requires publishing a report). */
export async function changeStatus(actor: Actor, bookingId: string, to: BookingStatus, note?: string) {
  if (actor.role === "FARMER") throw new BookingError("NOT_ALLOWED");
  if (to === "REPORT_READY") throw new BookingError("INVALID_TRANSITION");
  if (to === "SAMPLE_COLLECTED") {
    const { collectSample } = await import("@/lib/samples");
    return collectSample(actor, bookingId, { depthCm: 15, condition: "NORMAL" }, note);
  }
  const booking = await withRetry(async (tx) => {
    const b = await loadForChange(tx, actor, bookingId);
    await applyTransition(tx, b.id, b.status, to, actor.id, note);
    if (to === "CANCELLED") await releaseSeat(tx, b.slotId);
    return b;
  });
  await notifyStatus(booking, to);
  return booking;
}
