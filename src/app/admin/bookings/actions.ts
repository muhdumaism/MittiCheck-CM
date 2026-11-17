"use server";

import { revalidatePath } from "next/cache";
import type { BookingStatus, PaymentStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, assertLabAccess, type CurrentUser } from "@/lib/auth/session";
import { runAction, UserFacingError, type ActionResult } from "@/lib/action";
import { cancelBooking, changeStatus, type Actor } from "@/lib/booking/service";
import { BookingError } from "@/lib/booking/rules";
import { audit } from "@/lib/audit";
import { BOOKING_STATUSES, PAYMENT_STATUSES } from "@/lib/queries/admin-bookings";

function actorOf(user: CurrentUser): Actor {
  return { id: user.id, role: user.role, labId: user.labId };
}

export async function changeStatusAction(bookingId: string, to: BookingStatus, note: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    if (!BOOKING_STATUSES.includes(to)) throw new BookingError("INVALID_TRANSITION");
    const cleanNote = note.trim().slice(0, 300) || undefined;
    if (to === "CANCELLED") await cancelBooking(actorOf(user), bookingId, cleanNote);
    else await changeStatus(actorOf(user), bookingId, to, cleanNote);
    revalidatePath("/admin", "layout");
    return undefined;
  });
}

/** Bulk "sample collected" / "no-show" from the bookings table. Each booking is checked and changed on its own. */
export async function bulkStatusAction(ids: string[], to: "SAMPLE_COLLECTED" | "NO_SHOW"): Promise<ActionResult<{ done: number; failed: number }>> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const list = z.array(z.string()).max(200).parse(ids);
    if (to !== "SAMPLE_COLLECTED" && to !== "NO_SHOW") throw new BookingError("INVALID_TRANSITION");
    let done = 0;
    let failed = 0;
    for (const id of list) {
      try {
        await changeStatus(actorOf(user), id, to, "bulk");
        done++;
      } catch {
        failed++;
      }
    }
    revalidatePath("/admin", "layout");
    return { done, failed };
  });
}

export async function updatePaymentAction(bookingId: string, payment: PaymentStatus): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    if (!PAYMENT_STATUSES.includes(payment)) throw new UserFacingError("validation");
    const b = await prisma.booking.findUnique({ where: { id: bookingId }, include: { slot: true } });
    if (!b) throw new BookingError("NOT_FOUND");
    assertLabAccess(user, b.slot.labId);
    await prisma.booking.update({ where: { id: b.id }, data: { paymentStatus: payment } });
    await audit(user.id, "booking.payment", "Booking", b.id, { from: b.paymentStatus, to: payment, code: b.code });
    revalidatePath("/admin/bookings");
    return undefined;
  });
}

export async function saveViewAction(name: string, query: string): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const data = z.object({ name: z.string().trim().min(1, "name").max(40), query: z.string().max(500) }).parse({ name, query });
    const view = await prisma.savedView.create({ data: { userId: user.id, name: data.name, query: data.query.replace(/(^|&)(page|open)=[^&]*/g, "") } });
    revalidatePath("/admin/bookings");
    return { id: view.id };
  });
}

export async function deleteViewAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    await prisma.savedView.deleteMany({ where: { id, userId: user.id } });
    revalidatePath("/admin/bookings");
    return undefined;
  });
}
