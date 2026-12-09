/**
 * Safe setup: adds the ready-made labs, soil test types and upcoming time slots WITHOUT deleting anything.
 * - A lab (matched by code) or test type (matched by name) that already exists is left exactly as it is.
 * - Slots are added Monday–Saturday for the next CATALOG_SLOT_DAYS days (default 28); existing slots,
 *   including ones an admin blocked or resized, are never changed.
 * Safe to run again and again (e.g. on every container start with SEED_CATALOG=1, which also keeps
 * the slot calendar topped up). Run by hand: npx tsx prisma/seed-catalog.ts
 */
import { PrismaClient } from "@prisma/client";
import { addDays, istDate, istInstant, weekday } from "../src/lib/time";
import { LABS, SESSIONS, SLOT_CAPACITY, TEST_TYPES } from "./catalog";

const prisma = new PrismaClient();

async function main() {
  const days = Math.min(90, Math.max(1, Number(process.env.CATALOG_SLOT_DAYS) || 28));
  const today = istDate();
  let labsAdded = 0;
  let testsAdded = 0;
  let slotsAdded = 0;

  const labIds: string[] = [];
  for (const lab of LABS) {
    const existing = await prisma.lab.findUnique({ where: { code: lab.code } });
    if (existing) {
      labIds.push(existing.id);
      continue;
    }
    const created = await prisma.lab.create({ data: lab });
    labIds.push(created.id);
    labsAdded++;
  }

  for (const tt of TEST_TYPES) {
    const existing = await prisma.testType.findFirst({ where: { name: tt.name } });
    if (existing) continue;
    await prisma.testType.create({ data: tt });
    testsAdded++;
  }

  // Slots for the ready-made labs that are active (an admin may have switched one off).
  const activeLabs = await prisma.lab.findMany({ where: { id: { in: labIds }, isActive: true }, select: { id: true } });
  const lastDay = addDays(today, days);
  for (const { id: labId } of activeLabs) {
    const existing = await prisma.slot.findMany({ where: { labId, date: { gte: today, lte: lastDay } }, select: { date: true, startTime: true } });
    const have = new Set(existing.map((s) => `${s.date}|${s.startTime}`));
    const rows = [];
    for (let d = 0; d <= days; d++) {
      const date = addDays(today, d);
      if (weekday(date) === 0) continue; // closed on Sundays
      for (const [start, end] of SESSIONS) {
        const startsAt = istInstant(date, start);
        if (startsAt.getTime() <= Date.now()) continue; // don't create slots that have already started
        if (have.has(`${date}|${start}`)) continue;
        rows.push({ labId, date, startTime: start, endTime: end, startsAt, capacity: SLOT_CAPACITY });
      }
    }
    if (rows.length) {
      await prisma.slot.createMany({ data: rows });
      slotsAdded += rows.length;
    }
  }

  console.log(`Catalogue ready: ${labsAdded} lab(s), ${testsAdded} test type(s) and ${slotsAdded} slot(s) added (nothing removed or changed).`);
}

main()
  .catch((err) => {
    console.error("Catalogue setup failed:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
