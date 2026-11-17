import "server-only";
import { prisma } from "@/lib/db";
import { ForbiddenError, type CurrentUser } from "@/lib/auth/session";
import { canTransition, FLOW } from "@/lib/booking/rules";
import type { BookingStatus } from "@prisma/client";

export interface BookingDetail {
  id: string;
  code: string;
  status: BookingStatus;
  paymentStatus: "PENDING" | "PAID" | "WAIVED";
  plannedCrop: string;
  notes: string | null;
  createdAt: string;
  farmer: { id: string; name: string; phone: string; village: string | null; district: string | null; language: string };
  farm: { label: string; village: string; surveyNumber: string | null; areaAcres: number; irrigation: string };
  test: { name: string; nameHi: string; price: number };
  slot: { date: string; startTime: string; endTime: string };
  lab: { name: string; phone: string };
  sample: { id: string; sampleCode: string; collectedAt: string; depthCm: number; condition: string } | null;
  report: { id: string; version: number; verifyCode: string | null; publishedAt: string | null } | null;
  hasDraft: boolean;
  events: { id: string; status: BookingStatus; note: string | null; createdAt: string; by: string | null }[];
  nextStatuses: BookingStatus[];
}

/** Full booking detail for the admin drawer/page. Staff get ForbiddenError for another lab's booking. */
export async function getBookingDetail(id: string, user: CurrentUser): Promise<BookingDetail | null> {
  const b = await prisma.booking.findUnique({
    where: { id },
    include: {
      farmer: true,
      farm: true,
      testType: true,
      slot: { include: { lab: true } },
      sample: true,
      events: { orderBy: { createdAt: "asc" }, include: { changedBy: { select: { name: true } } } },
      reports: { orderBy: { version: "desc" } },
    },
  });
  if (!b) return null;
  if (user.role === "STAFF" && user.labId !== b.slot.labId) throw new ForbiddenError();
  if (user.role === "FARMER") throw new ForbiddenError();

  const current = b.reports.find((r) => r.isCurrent && r.publishedAt);
  // REPORT_READY is reached only by publishing results, so it is not offered as a manual change.
  const candidates: BookingStatus[] = [...FLOW.filter((s) => s !== "REPORT_READY"), "CANCELLED", "NO_SHOW"];
  return {
    id: b.id,
    code: b.code,
    status: b.status,
    paymentStatus: b.paymentStatus,
    plannedCrop: b.plannedCrop,
    notes: b.notes,
    createdAt: b.createdAt.toISOString(),
    farmer: { id: b.farmer.id, name: b.farmer.name, phone: b.farmer.phone, village: b.farmer.village, district: b.farmer.district, language: b.farmer.language },
    farm: { label: b.farm.label, village: b.farm.village, surveyNumber: b.farm.surveyNumber, areaAcres: b.farm.areaAcres, irrigation: b.farm.irrigation },
    test: { name: b.testType.name, nameHi: b.testType.nameHi, price: b.testType.price },
    slot: { date: b.slot.date, startTime: b.slot.startTime, endTime: b.slot.endTime },
    lab: { name: b.slot.lab.name, phone: b.slot.lab.phone },
    sample: b.sample ? { id: b.sample.id, sampleCode: b.sample.sampleCode, collectedAt: b.sample.collectedAt.toISOString(), depthCm: b.sample.depthCm, condition: b.sample.condition } : null,
    report: current ? { id: current.id, version: current.version, verifyCode: current.verifyCode, publishedAt: current.publishedAt?.toISOString() ?? null } : null,
    hasDraft: b.reports.some((r) => !r.publishedAt),
    events: b.events.map((e) => ({ id: e.id, status: e.status, note: e.note, createdAt: e.createdAt.toISOString(), by: e.changedBy?.name ?? null })),
    nextStatuses: candidates.filter((s) => canTransition(b.status, s)),
  };
}
