import { randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { BookingError } from "@/lib/booking/rules";
import { applyTransition, notifyStatus, withRetry, type Actor } from "@/lib/booking/service";
import { notify } from "@/lib/notify";
import { getSoilRanges } from "@/lib/settings";
import { rateAll, type SoilValues } from "@/lib/soil/ratings";
import { buildRecommendations } from "@/lib/soil/recommendations";

// No 0/O/1/I/L to keep codes easy to read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function makeVerifyCode(len = 8): string {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(0, ALPHABET.length)];
  return s;
}

async function loadBookingForResults(tx: Prisma.TransactionClient, actor: Actor, bookingId: string) {
  if (actor.role === "FARMER") throw new BookingError("NOT_ALLOWED");
  const b = await tx.booking.findUnique({ where: { id: bookingId }, include: { slot: true, sample: true } });
  if (!b) throw new BookingError("NOT_FOUND");
  if (actor.role === "STAFF" && b.slot.labId !== actor.labId) throw new BookingError("NOT_ALLOWED");
  if (!b.sample || !["SAMPLE_COLLECTED", "IN_TESTING", "REPORT_READY"].includes(b.status)) throw new BookingError("INVALID_TRANSITION");
  return b;
}

function json(v: unknown) {
  return v as Prisma.InputJsonValue;
}

/** Saves (or updates) the single draft for a booking. The first save moves SAMPLE_COLLECTED → IN_TESTING. */
export async function saveDraft(actor: Actor, bookingId: string, values: SoilValues, remarks: string | null) {
  const ranges = await getSoilRanges();
  let movedToTesting = false;
  const result = await withRetry(async (tx) => {
    const b = await loadBookingForResults(tx, actor, bookingId);
    const ratings = rateAll(values, ranges);
    const recommendations = buildRecommendations(ratings, b.plannedCrop);
    const draft = await tx.report.findFirst({ where: { bookingId, publishedAt: null } });
    const current = await tx.report.findFirst({ where: { bookingId, isCurrent: true, publishedAt: { not: null } } });
    const data = { values: json(values), ratings: json(ratings), recommendations: json(recommendations), remarks };
    const report = draft
      ? await tx.report.update({ where: { id: draft.id }, data })
      : await tx.report.create({ data: { bookingId, ...data, version: (current?.version ?? 0) + 1, isCurrent: false } });
    if (b.status === "SAMPLE_COLLECTED") {
      await applyTransition(tx, b.id, "SAMPLE_COLLECTED", "IN_TESTING", actor.id);
      movedToTesting = true;
    }
    return { booking: b, report };
  });
  if (movedToTesting) await notifyStatus(result.booking, "IN_TESTING");
  return result.report;
}

/**
 * Publishes results. First publish: booking → REPORT_READY. If a report is
 * already published, this creates a new version and keeps the old one
 * (isCurrent = false) for the record.
 */
export async function publishReport(actor: Actor, bookingId: string, values: SoilValues, remarks: string | null) {
  const ranges = await getSoilRanges();
  const result = await withRetry(async (tx) => {
    const b = await loadBookingForResults(tx, actor, bookingId);
    const ratings = rateAll(values, ranges);
    const recommendations = buildRecommendations(ratings, b.plannedCrop);
    const current = await tx.report.findFirst({ where: { bookingId, isCurrent: true, publishedAt: { not: null } } });
    const draft = await tx.report.findFirst({ where: { bookingId, publishedAt: null } });
    const isRevision = !!current;
    if (current) await tx.report.update({ where: { id: current.id }, data: { isCurrent: false } });

    const data = {
      values: json(values),
      ratings: json(ratings),
      recommendations: json(recommendations),
      remarks,
      publishedAt: new Date(),
      verifiedById: actor.id,
      verifyCode: makeVerifyCode(),
      isCurrent: true,
      version: (current?.version ?? 0) + 1,
    };
    const report = draft ? await tx.report.update({ where: { id: draft.id }, data }) : await tx.report.create({ data: { bookingId, ...data } });

    if (b.status === "SAMPLE_COLLECTED") await applyTransition(tx, b.id, "SAMPLE_COLLECTED", "IN_TESTING", actor.id);
    if (b.status !== "REPORT_READY") await applyTransition(tx, b.id, "IN_TESTING", "REPORT_READY", actor.id);
    else await tx.statusEvent.create({ data: { bookingId: b.id, status: "REPORT_READY", changedById: actor.id, note: `revised:v${data.version}` } });
    return { booking: b, report, isRevision };
  });

  const link = `/app/reports/${result.report.id}`;
  if (result.isRevision) await notify(result.booking.farmerId, "report_revised", { code: result.booking.code, version: result.report.version }, link);
  else await notifyStatus(result.booking, "REPORT_READY", {}, link);
  return result.report;
}

export const reportInclude = {
  booking: {
    include: {
      farmer: true,
      farm: true,
      testType: true,
      sample: true,
      slot: { include: { lab: true } },
    },
  },
  verifiedBy: true,
} satisfies Prisma.ReportInclude;

export type FullReport = Prisma.ReportGetPayload<{ include: typeof reportInclude }>;

export async function getFullReport(id: string) {
  return prisma.report.findUnique({ where: { id }, include: reportInclude });
}
