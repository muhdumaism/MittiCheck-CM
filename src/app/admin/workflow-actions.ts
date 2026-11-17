"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser, type CurrentUser } from "@/lib/auth/session";
import { runAction, UserFacingError, type ActionResult } from "@/lib/action";
import { collectSample } from "@/lib/samples";
import { publishReport, saveDraft } from "@/lib/reports";
import { resultSchema, sampleSchema } from "@/lib/validation/schemas";
import type { Actor } from "@/lib/booking/service";
import type { SoilValues } from "@/lib/soil/ratings";

function actorOf(user: CurrentUser): Actor {
  return { id: user.id, role: user.role, labId: user.labId };
}

export async function collectSampleAction(input: { bookingId: string; depthCm: number; condition: string }): Promise<ActionResult<{ sampleId: string; sampleCode: string }>> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const data = sampleSchema.parse(input);
    const { sample } = await collectSample(actorOf(user), data.bookingId, { depthCm: data.depthCm, condition: data.condition });
    revalidatePath("/admin", "layout");
    return { sampleId: sample.id, sampleCode: sample.sampleCode };
  });
}

function cleanValues(values: Record<string, number | undefined>): SoilValues {
  const out: SoilValues = {};
  for (const [k, v] of Object.entries(values)) if (typeof v === "number" && Number.isFinite(v)) out[k as keyof SoilValues] = v;
  return out;
}

export async function saveDraftAction(input: { bookingId: string; values: Record<string, unknown>; remarks?: string }): Promise<ActionResult<{ savedAt: string }>> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const data = resultSchema.parse(input);
    const values = cleanValues(data.values);
    if (Object.keys(values).length === 0) throw new UserFacingError("noValues");
    await saveDraft(actorOf(user), data.bookingId, values, data.remarks || null);
    revalidatePath("/admin/results");
    return { savedAt: new Date().toISOString() };
  });
}

/** Publishes (or revises) results; returns the next sample in this lab's queue so the technician can keep going. */
export async function publishAction(input: { bookingId: string; values: Record<string, unknown>; remarks?: string }): Promise<ActionResult<{ reportId: string; version: number; nextId: string | null }>> {
  return runAction(async () => {
    const user = await requireUser(["STAFF", "ADMIN"]);
    const data = resultSchema.parse(input);
    const values = cleanValues(data.values);
    if (Object.keys(values).length === 0) throw new UserFacingError("noValues");
    const report = await publishReport(actorOf(user), data.bookingId, values, data.remarks || null);
    const booking = await prisma.booking.findUniqueOrThrow({ where: { id: data.bookingId }, include: { slot: true } });
    const next = await prisma.booking.findFirst({
      where: { id: { not: booking.id }, status: { in: ["SAMPLE_COLLECTED", "IN_TESTING"] }, slot: { labId: booking.slot.labId } },
      orderBy: { sample: { collectedAt: "asc" } },
      select: { id: true },
    });
    revalidatePath("/admin", "layout");
    return { reportId: report.id, version: report.version, nextId: next?.id ?? null };
  });
}
