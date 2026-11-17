import { prisma } from "@/lib/db";
import { istDate } from "@/lib/time";
import { BookingError } from "@/lib/booking/rules";
import { applyTransition, notifyStatus, withRetry, type Actor } from "@/lib/booking/service";

export const SAMPLE_CONDITIONS = ["NORMAL", "MOIST", "DRY", "CONTAMINATED"] as const;
export type SampleCondition = (typeof SAMPLE_CONDITIONS)[number];

/** "MC-CBE-261116-007": lab code + IST date + running number for that lab and day. */
export async function collectSample(actor: Actor, bookingId: string, input: { depthCm: number; condition: SampleCondition }, note?: string) {
  if (actor.role === "FARMER") throw new BookingError("NOT_ALLOWED");
  const now = new Date();
  const result = await withRetry(async (tx) => {
    const b = await tx.booking.findUnique({ where: { id: bookingId }, include: { slot: { include: { lab: true } }, sample: true } });
    if (!b) throw new BookingError("NOT_FOUND");
    if (actor.role === "STAFF" && b.slot.labId !== actor.labId) throw new BookingError("NOT_ALLOWED");
    if (b.status !== "BOOKED" || b.sample) throw new BookingError("INVALID_TRANSITION");

    const prefix = `MC-${b.slot.lab.code}-${istDate(now).replace(/-/g, "").slice(2)}-`;
    const last = await tx.sample.findFirst({ where: { sampleCode: { startsWith: prefix } }, orderBy: { sampleCode: "desc" } });
    const n = last ? Number(last.sampleCode.slice(prefix.length)) + 1 : 1;
    const sample = await tx.sample.create({
      data: { bookingId: b.id, sampleCode: `${prefix}${String(n).padStart(3, "0")}`, collectedById: actor.id, depthCm: input.depthCm, condition: input.condition, collectedAt: now },
    });
    await applyTransition(tx, b.id, "BOOKED", "SAMPLE_COLLECTED", actor.id, note);
    return { booking: b, sample };
  });
  await notifyStatus(result.booking, "SAMPLE_COLLECTED", { sampleCode: result.sample.sampleCode });
  return result;
}

export async function getSampleForLabel(sampleId: string) {
  return prisma.sample.findUnique({
    where: { id: sampleId },
    include: { booking: { include: { farmer: true, farm: true, testType: true, slot: { include: { lab: true } } } } },
  });
}
