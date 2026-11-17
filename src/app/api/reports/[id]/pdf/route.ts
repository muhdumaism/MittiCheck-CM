import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getFullReport } from "@/lib/reports";
import { renderReportPdf } from "@/lib/pdf/render";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PDF of a published report: the farmer's own, staff of that lab, or any admin. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const report = await getFullReport(id);
  const b = report?.booking;
  const allowed = b && (b.farmerId === user.id || user.role === "ADMIN" || (user.role === "STAFF" && user.labId === b.slot.labId));
  if (!report || !report.publishedAt || !allowed) return NextResponse.json({ error: "not found" }, { status: 404 });

  try {
    const pdf = await renderReportPdf(report);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="MittiCheck-${b!.code}-v${report.version}.pdf"`,
        // A published version never changes, so the browser/service worker may keep it.
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (err) {
    console.error("[pdf] render failed", err);
    return NextResponse.json({ error: "render failed" }, { status: 500 });
  }
}
