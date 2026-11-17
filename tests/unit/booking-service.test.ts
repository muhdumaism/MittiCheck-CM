import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { cancelBooking, changeStatus, createBooking, rescheduleBooking } from "@/lib/booking/service";
import { BookingError } from "@/lib/booking/rules";
import { collectSample } from "@/lib/samples";
import { publishReport, saveDraft } from "@/lib/reports";
import { makeFarmer, makeLab, makePastSlot, makeSlot, makeStaff, makeTestType } from "./factory";

let testTypeId: string;

beforeAll(async () => {
  testTypeId = (await makeTestType()).id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

const farmerActor = (f: { id: string }) => ({ id: f.id, role: "FARMER" as const, labId: null });

async function book(farmer: Awaited<ReturnType<typeof makeFarmer>>, slotId: string, opts: { now?: Date } = {}) {
  return createBooking(farmerActor(farmer), { farmerId: farmer.id, farmId: farmer.farms[0].id, slotId, testTypeId, plannedCrop: "wheat" }, { skipNotify: true, ...opts });
}

describe("capacity", () => {
  it("20 concurrent bookings on a capacity-5 slot: exactly 5 succeed", async () => {
    const lab = await makeLab();
    const slot = await makeSlot(lab.id, { capacity: 5 });
    const farmers = await Promise.all(Array.from({ length: 20 }, () => makeFarmer()));

    const results = await Promise.allSettled(farmers.map((f) => book(f, slot.id)));
    const ok = results.filter((r) => r.status === "fulfilled");
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");

    expect(ok).toHaveLength(5);
    expect(failed).toHaveLength(15);
    for (const f of failed) expect((f.reason as BookingError).code).toBe("SLOT_FULL");

    const fresh = await prisma.slot.findUniqueOrThrow({ where: { id: slot.id } });
    expect(fresh.bookedCount).toBe(5);
    expect(await prisma.booking.count({ where: { slotId: slot.id } })).toBe(5);
    // Codes are unique even under contention.
    const codes = ok.map((r) => (r as PromiseFulfilledResult<{ code: string }>).value.code);
    expect(new Set(codes).size).toBe(5);
  }, 60_000);

  it("rejects blocked and past slots", async () => {
    const lab = await makeLab();
    const farmer = await makeFarmer();
    const blocked = await makeSlot(lab.id, { isBlocked: true });
    const past = await makePastSlot(lab.id);
    await expect(book(farmer, blocked.id)).rejects.toMatchObject({ code: "SLOT_BLOCKED" });
    await expect(book(farmer, past.id)).rejects.toMatchObject({ code: "SLOT_PAST" });
  });

  it("limits a farmer to 3 active bookings", async () => {
    const lab = await makeLab();
    const farmer = await makeFarmer();
    for (let i = 0; i < 3; i++) await book(farmer, (await makeSlot(lab.id)).id);
    await expect(book(farmer, (await makeSlot(lab.id)).id)).rejects.toMatchObject({ code: "TOO_MANY_ACTIVE" });
  });

  it("won't book someone else's farm", async () => {
    const lab = await makeLab();
    const a = await makeFarmer();
    const b = await makeFarmer();
    const slot = await makeSlot(lab.id);
    await expect(createBooking(farmerActor(a), { farmerId: a.id, farmId: b.farms[0].id, slotId: slot.id, testTypeId, plannedCrop: "wheat" }, { skipNotify: true })).rejects.toMatchObject({ code: "FARM_NOT_FOUND" });
  });
});

describe("cancel and reschedule", () => {
  it("cancelling frees the seat and writes a status event + notification", async () => {
    const lab = await makeLab();
    const farmer = await makeFarmer();
    const slot = await makeSlot(lab.id, { capacity: 1 });
    const b = await book(farmer, slot.id);
    await cancelBooking(farmerActor(farmer), b.id);
    expect((await prisma.slot.findUniqueOrThrow({ where: { id: slot.id } })).bookedCount).toBe(0);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: b.id } })).status).toBe("CANCELLED");
    expect(await prisma.statusEvent.count({ where: { bookingId: b.id, status: "CANCELLED" } })).toBe(1);
    expect(await prisma.notification.count({ where: { userId: farmer.id, type: "booking_cancelled" } })).toBe(1);
    // Seat is available again.
    const other = await makeFarmer();
    await expect(book(other, slot.id)).resolves.toBeTruthy();
  });

  it("farmers can't cancel within 2 hours of the slot", async () => {
    const lab = await makeLab();
    const farmer = await makeFarmer();
    const slot = await makeSlot(lab.id);
    const b = await book(farmer, slot.id);
    const almostThere = new Date(slot.startsAt.getTime() - 60 * 60 * 1000);
    await expect(cancelBooking(farmerActor(farmer), b.id, undefined, { now: almostThere })).rejects.toMatchObject({ code: "CUTOFF_PASSED" });
  });

  it("rescheduling moves the seat between slots", async () => {
    const lab = await makeLab();
    const farmer = await makeFarmer();
    const s1 = await makeSlot(lab.id);
    const s2 = await makeSlot(lab.id, { daysAhead: 3 });
    const b = await book(farmer, s1.id);
    await rescheduleBooking(farmerActor(farmer), b.id, s2.id);
    expect((await prisma.slot.findUniqueOrThrow({ where: { id: s1.id } })).bookedCount).toBe(0);
    expect((await prisma.slot.findUniqueOrThrow({ where: { id: s2.id } })).bookedCount).toBe(1);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: b.id } })).slotId).toBe(s2.id);
  });
});

describe("lab workflow", () => {
  it("collect → draft → publish → revise, forward-only, with events and notifications", async () => {
    const lab = await makeLab();
    const staff = await makeStaff(lab.id);
    const actor = { id: staff.id, role: "STAFF" as const, labId: lab.id };
    const farmer = await makeFarmer();
    const b = await book(farmer, (await makeSlot(lab.id)).id);

    // Can't skip ahead.
    await expect(changeStatus(actor, b.id, "IN_TESTING")).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
    await expect(changeStatus(actor, b.id, "REPORT_READY")).rejects.toMatchObject({ code: "INVALID_TRANSITION" });

    const { sample } = await collectSample(actor, b.id, { depthCm: 15, condition: "NORMAL" });
    expect(sample.sampleCode).toMatch(new RegExp(`^MC-${lab.code}-\\d{6}-001$`));

    await saveDraft(actor, b.id, { ph: 7.1, n: 200 }, null);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: b.id } })).status).toBe("IN_TESTING");

    const v1 = await publishReport(actor, b.id, { ph: 7.1, n: 200, p: 12, k: 150, oc: 0.4, ec: 0.3 }, "ok");
    expect(v1.version).toBe(1);
    expect(v1.verifyCode).toMatch(/^[2-9A-Z]{8}$/);
    expect((v1.ratings as Record<string, string>).n).toBe("low");
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: b.id } })).status).toBe("REPORT_READY");
    expect(await prisma.notification.count({ where: { userId: farmer.id, type: "report_ready" } })).toBe(1);

    const v2 = await publishReport(actor, b.id, { ph: 7.1, n: 300, p: 12, k: 150, oc: 0.4, ec: 0.3 }, "corrected N");
    expect(v2.version).toBe(2);
    const all = await prisma.report.findMany({ where: { bookingId: b.id }, orderBy: { version: "asc" } });
    expect(all.map((r) => [r.version, r.isCurrent])).toEqual([
      [1, false],
      [2, true],
    ]);

    const statuses = (await prisma.statusEvent.findMany({ where: { bookingId: b.id }, orderBy: { createdAt: "asc" } })).map((e) => e.status);
    expect(statuses).toEqual(["BOOKED", "SAMPLE_COLLECTED", "IN_TESTING", "REPORT_READY", "REPORT_READY"]);
  });

  it("staff from another lab are blocked", async () => {
    const labA = await makeLab();
    const labB = await makeLab();
    const staffB = await makeStaff(labB.id);
    const farmer = await makeFarmer();
    const b = await book(farmer, (await makeSlot(labA.id)).id);
    await expect(collectSample({ id: staffB.id, role: "STAFF", labId: labB.id }, b.id, { depthCm: 15, condition: "NORMAL" })).rejects.toMatchObject({ code: "NOT_ALLOWED" });
    await expect(changeStatus({ id: staffB.id, role: "STAFF", labId: labB.id }, b.id, "NO_SHOW")).rejects.toMatchObject({ code: "NOT_ALLOWED" });
  });

  it("no-show only from BOOKED", async () => {
    const lab = await makeLab();
    const staff = await makeStaff(lab.id);
    const actor = { id: staff.id, role: "STAFF" as const, labId: lab.id };
    const farmer = await makeFarmer();
    const b = await book(farmer, (await makeSlot(lab.id)).id);
    await collectSample(actor, b.id, { depthCm: 15, condition: "DRY" });
    await expect(changeStatus(actor, b.id, "NO_SHOW")).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
  });
});
