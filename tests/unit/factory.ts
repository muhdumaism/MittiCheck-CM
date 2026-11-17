import { prisma } from "@/lib/db";
import { istInstant } from "@/lib/time";

let n = 0;
const uid = () => `${Date.now().toString(36)}${(n++).toString(36)}`;

export async function makeLab() {
  const code = `T${(n++ % 26 + 10).toString(36).toUpperCase()}${(n % 26 + 10).toString(36).toUpperCase()}${uid().slice(-2).toUpperCase().replace(/[^A-Z]/g, "Q")}`.slice(0, 5);
  return prisma.lab.create({ data: { name: `Test lab ${uid()}`, code: `${code}`.replace(/[^A-Z]/g, "X"), address: "Test road", district: "Testpur", state: "TS", phone: "0123456789", openTime: "09:00", closeTime: "17:00" } });
}

export async function makeSlot(labId: string, opts: { daysAhead?: number; capacity?: number; isBlocked?: boolean; startTime?: string } = {}) {
  const startsAt = new Date(Date.now() + (opts.daysAhead ?? 2) * 86_400_000);
  const date = new Date(startsAt.getTime() + 330 * 60_000).toISOString().slice(0, 10);
  const startTime = opts.startTime ?? `${String(10 + (n++ % 7)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  return prisma.slot.create({
    data: { labId, date, startTime, endTime: "18:00", startsAt: istInstant(date, startTime), capacity: opts.capacity ?? 5, isBlocked: opts.isBlocked ?? false },
  });
}

export async function makePastSlot(labId: string) {
  return prisma.slot.create({ data: { labId, date: "2020-01-01", startTime: "10:00", endTime: "13:00", startsAt: istInstant("2020-01-01", "10:00"), capacity: 5 } });
}

export async function makeFarmer() {
  const phone = `7${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;
  return prisma.user.create({
    data: { name: `Farmer ${uid()}`, phone, role: "FARMER", language: "en", village: "Testgaon", farms: { create: { label: "Field", village: "Testgaon", areaAcres: 2, irrigation: "RAINFED" } } },
    include: { farms: true },
  });
}

export async function makeStaff(labId: string) {
  const phone = `6${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;
  return prisma.user.create({ data: { name: `Staff ${uid()}`, phone, role: "STAFF", staffLabs: { create: { labId } } } });
}

export async function makeTestType() {
  return prisma.testType.create({ data: { name: "Basic", nameHi: "मूल", description: "Basic test", price: 100, turnaroundDays: 5, parameters: ["ph", "ec", "oc", "n", "p", "k"] } });
}
