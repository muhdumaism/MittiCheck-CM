import type { PrismaClient } from "@prisma/client";
import { addDays, istDate, istInstant, weekday } from "./time";
import { LABS, SESSIONS, SLOT_CAPACITY, TEST_TYPES } from "../config/catalog";

export interface CatalogueResult {
  labs: number;
  testTypes: number;
  slots: number;
}

/**
 * Adds the ready-made labs, soil test types and upcoming time slots WITHOUT deleting or changing anything.
 * - A lab (matched by code) or test type (matched by name) that already exists is left exactly as it is.
 * - Slots are added Monday–Saturday for the next `days` days for the ready-made labs that are active;
 *   existing slots, including blocked or resized ones, are never touched.
 * Used by the admin panel button and by prisma/seed-catalog.ts (SEED_CATALOG=1 on container start).
 */
export async function addCatalogue(prisma: PrismaClient, days = 28): Promise<CatalogueResult> {
  const today = istDate();
  const out: CatalogueResult = { labs: 0, testTypes: 0, slots: 0 };

  const labIds: string[] = [];
  for (const lab of LABS) {
    const existing = await prisma.lab.findUnique({ where: { code: lab.code } });
    if (existing) {
      labIds.push(existing.id);
      continue;
    }
    labIds.push((await prisma.lab.create({ data: lab })).id);
    out.labs++;
  }

  for (const tt of TEST_TYPES) {
    if (await prisma.testType.findFirst({ where: { name: tt.name } })) continue;
    await prisma.testType.create({ data: tt });
    out.testTypes++;
  }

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
        if (startsAt.getTime() <= Date.now()) continue; // never create slots that have already started
        if (have.has(`${date}|${start}`)) continue;
        rows.push({ labId, date, startTime: start, endTime: end, startsAt, capacity: SLOT_CAPACITY });
      }
    }
    if (rows.length) {
      await prisma.slot.createMany({ data: rows });
      out.slots += rows.length;
    }
  }
  return out;
}
