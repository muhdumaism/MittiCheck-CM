"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { createSession } from "@/lib/auth/session";
import { fail, runAction, UserFacingError, type ActionResult } from "@/lib/action";
import { bookingSchema, farmSchema, profileSchema, type BookingInput, type FarmFormValues, type ProfileInput } from "@/lib/validation/schemas";
import { cancelBooking, createBooking, rescheduleBooking } from "@/lib/booking/service";
import { isLocale } from "@/i18n/locales";

async function farmer() {
  const user = await requireUser(["FARMER"]);
  return { user, actor: { id: user.id, role: user.role, labId: null } as const };
}

// ---------- Notifications ----------

export async function markNotificationRead(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const { user } = await farmer();
    await prisma.notification.updateMany({ where: { id, userId: user.id, readAt: null }, data: { readAt: new Date() } });
    revalidatePath("/app", "layout");
    return undefined;
  });
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  return runAction(async () => {
    const { user } = await farmer();
    await prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
    revalidatePath("/app", "layout");
    return undefined;
  });
}

// ---------- Farms ----------

export async function saveFarm(input: FarmFormValues, farmId?: string): Promise<ActionResult<{ id: string; label: string }>> {
  return runAction(async () => {
    const { user } = await farmer();
    const data = farmSchema.parse(input);
    const clean = { ...data, surveyNumber: data.surveyNumber || null, lastCrop: data.lastCrop || null };
    if (farmId) {
      const res = await prisma.farm.updateMany({ where: { id: farmId, farmerId: user.id }, data: clean });
      if (res.count !== 1) throw new UserFacingError("forbidden");
      revalidatePath("/app/farms");
      return { id: farmId, label: clean.label };
    }
    const farm = await prisma.farm.create({ data: { ...clean, farmerId: user.id } });
    revalidatePath("/app/farms");
    return { id: farm.id, label: farm.label };
  });
}

export async function deleteFarm(farmId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { user } = await farmer();
    const farm = await prisma.farm.findFirst({ where: { id: farmId, farmerId: user.id }, include: { _count: { select: { bookings: true } } } });
    if (!farm) throw new UserFacingError("forbidden");
    if (farm._count.bookings > 0) throw new UserFacingError("farmHasBookings");
    await prisma.farm.delete({ where: { id: farm.id } });
    revalidatePath("/app/farms");
    return undefined;
  });
}

// ---------- Profile ----------

export async function updateProfile(input: ProfileInput): Promise<ActionResult> {
  return runAction(async () => {
    const { user } = await farmer();
    const data = profileSchema.parse(input);
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: data.name, village: data.village, district: data.district, state: data.state || null, language: isLocale(data.language) ? data.language : user.language },
    });
    await createSession(updated);
    revalidatePath("/", "layout");
    return undefined;
  });
}

// ---------- Bookings ----------

export async function createBookingAction(input: BookingInput): Promise<ActionResult<{ id: string; code: string }>> {
  return runAction(async () => {
    const { user, actor } = await farmer();
    const data = bookingSchema.parse(input);
    const booking = await createBooking(actor, { farmerId: user.id, farmId: data.farmId, slotId: data.slotId, testTypeId: data.testTypeId, plannedCrop: data.plannedCrop, notes: data.notes || null });
    revalidatePath("/app", "layout");
    return { id: booking.id, code: booking.code };
  });
}

export async function cancelBookingAction(bookingId: string): Promise<ActionResult> {
  return runAction(async () => {
    const { actor } = await farmer();
    await cancelBooking(actor, bookingId);
    revalidatePath("/app", "layout");
    return undefined;
  });
}

export async function rescheduleBookingAction(bookingId: string, slotId: string): Promise<ActionResult> {
  if (!slotId) return fail("fields.slot");
  return runAction(async () => {
    const { actor } = await farmer();
    await rescheduleBooking(actor, bookingId, slotId);
    revalidatePath("/app", "layout");
    return undefined;
  });
}
