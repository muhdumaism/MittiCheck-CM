import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser, getLabScope } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { bookingRowInclude, buildBookingOrder, buildBookingWhere, parseBookingFilters } from "@/lib/queries/admin-bookings";

export const dynamic = "force-dynamic";

function csvCell(v: unknown) {
  const s = v === null || v === undefined ? "" : String(v);
  // Prevent spreadsheet formula injection and escape quotes.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** CSV of every booking matching the current filters (within the caller's lab scope). */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "STAFF" && user.role !== "ADMIN")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const scope = await getLabScope(user);
  const filters = parseBookingFilters(Object.fromEntries(req.nextUrl.searchParams));
  const rows = await prisma.booking.findMany({
    where: buildBookingWhere(filters, scope),
    include: { ...bookingRowInclude, sample: { select: { sampleCode: true } }, farm: { select: { label: true, village: true, surveyNumber: true, areaAcres: true } } },
    orderBy: buildBookingOrder(filters),
    take: 10000,
  });
  const header = ["code", "status", "payment", "slot_date", "slot_time", "lab", "farmer", "phone", "village", "farm", "survey_no", "area_acres", "test", "planned_crop", "sample_code", "created_at"];
  const lines = [header.join(",")];
  for (const b of rows) {
    lines.push(
      [b.code, b.status, b.paymentStatus, b.slot.date, b.slot.startTime, b.slot.lab.name, b.farmer.name, b.farmer.phone, b.farm.village, b.farm.label, b.farm.surveyNumber, b.farm.areaAcres, b.testType.name, b.plannedCrop, b.sample?.sampleCode, b.createdAt.toISOString()]
        .map(csvCell)
        .join(","),
    );
  }
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse("﻿" + lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="mitticheck-bookings-${stamp}.csv"` },
  });
}
