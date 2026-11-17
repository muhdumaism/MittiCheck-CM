"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, getLabScope, ForbiddenError, type CurrentUser } from "@/lib/auth/session";
import { runAction, UserFacingError, type ActionResult } from "@/lib/action";
import { cropSchema, farmSchema, phoneSchema, type FarmFormValues } from "@/lib/validation/schemas";
import { farmerScopeWhere } from "@/lib/queries/scope";
import { createBooking } from "@/lib/booking/service";
import { audit } from "@/lib/audit";
import { isLocale } from "@/i18n/locales";

async function assertFarmerInScope(user: CurrentUser, farmerId: string) {
  const scope = await getLabScope(user);
  const farmer = await prisma.user.findFirst({ where: { AND: [{ id: farmerId }, await farmerScopeWhere(scope)] } });
  if (!farmer) throw new ForbiddenError();
  return farmer;
}

const walkInSchema = z.object({
  name: z.string().trim().min(2, "name").max(80),
  phone: phoneSchema,
  village: z.string().trim().min(2, "village").max(80),
  district: z.string().trim().min(2, "district").max(80),
  language: z.string().refine(isLocale),
});

/** Registers a walk-in farmer (e.g. no smartphone). They can still log in later with the same number. */
export async function createFarmerAction(input: z.input<typeof walkInSchema>): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const data = walkInSchema.parse(input);
    const exists = await prisma.user.findUnique({ where: { phone: data.phone } });
    if (exists) throw new UserFacingError("phoneTaken");
    const lab = user.labId ? await prisma.lab.findUnique({ where: { id: user.labId } }) : null;
    const farmer = await prisma.user.create({ data: { ...data, role: "FARMER", state: lab?.state ?? null } });
    await audit(user.id, "farmer.create", "User", farmer.id, { phone: data.phone });
    revalidatePath("/admin/farmers");
    return { id: farmer.id };
  });
}

export async function adminSaveFarmAction(farmerId: string, input: FarmFormValues): Promise<ActionResult<{ id: string; label: string }>> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    await assertFarmerInScope(user, farmerId);
    const data = farmSchema.parse(input);
    const farm = await prisma.farm.create({ data: { ...data, surveyNumber: data.surveyNumber || null, lastCrop: data.lastCrop || null, farmerId } });
    revalidatePath(`/admin/farmers/${farmerId}`);
    return { id: farm.id, label: farm.label };
  });
}

const behalfSchema = z.object({
  farmerId: z.string().min(1),
  farmId: z.string().min(1, "farm"),
  testTypeId: z.string().min(1, "testType"),
  slotId: z.string().min(1, "slot"),
  plannedCrop: cropSchema,
  paymentStatus: z.enum(["PENDING", "PAID", "WAIVED"]),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

/** Book for a walk-in farmer. Same transactional rules as farmer bookings (capacity, 3 active, past/blocked slots). */
export async function bookOnBehalfAction(input: z.input<typeof behalfSchema>): Promise<ActionResult<{ id: string; code: string }>> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const data = behalfSchema.parse(input);
    await assertFarmerInScope(user, data.farmerId);
    const booking = await createBooking(
      { id: user.id, role: user.role, labId: user.labId },
      { farmerId: data.farmerId, farmId: data.farmId, slotId: data.slotId, testTypeId: data.testTypeId, plannedCrop: data.plannedCrop, notes: data.notes || null, paymentStatus: data.paymentStatus },
    );
    await audit(user.id, "booking.onBehalf", "Booking", booking.id, { code: booking.code, farmerId: data.farmerId });
    revalidatePath("/admin", "layout");
    return { id: booking.id, code: booking.code };
  });
}
