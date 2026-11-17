import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { istInstant } from "@/lib/time";
import { getTranslator } from "@/i18n/translator";

function icsDate(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function esc(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/** Calendar file for one booking (farmer's own, or staff of that lab). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const b = await prisma.booking.findUnique({ where: { id }, include: { slot: { include: { lab: true } }, testType: true, farm: true } });
  const allowed = b && (b.farmerId === user.id || user.role === "ADMIN" || (user.role === "STAFF" && user.labId === b.slot.labId));
  if (!b || !allowed) return NextResponse.json({ error: "not found" }, { status: 404 });

  const { t } = await getTranslator(user.language);
  const start = istInstant(b.slot.date, b.slot.startTime);
  const end = istInstant(b.slot.date, b.slot.endTime);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MittiCheck//Soil test booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${b.id}@mitticheck`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${esc(`${t("book.title")} – ${b.code}`)}`,
    `LOCATION:${esc(`${b.slot.lab.name}, ${b.slot.lab.address}`)}`,
    `DESCRIPTION:${esc(`${t("book.bookingCode")}: ${b.code}\n${b.farm.label}\n${t("book.sampleDont")}`)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT12H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(b.code)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new NextResponse(lines.join("\r\n"), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${b.code}.ics"` },
  });
}
