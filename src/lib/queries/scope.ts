import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

/**
 * Farmers a lab may see: those who have booked at the lab, or who live in
 * the lab's district (so staff can find walk-in farmers before their first booking).
 */
export async function farmerScopeWhere(labId: string | null): Promise<Prisma.UserWhereInput> {
  if (!labId) return { role: "FARMER" };
  const lab = await prisma.lab.findUnique({ where: { id: labId }, select: { district: true } });
  return { role: "FARMER", OR: [{ bookings: { some: { slot: { labId } } } }, ...(lab ? [{ district: lab.district }] : [])] };
}
