import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getLabAvailability } from "@/lib/slots";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const labId = req.nextUrl.searchParams.get("labId");
  if (!labId) return NextResponse.json({ error: "labId required" }, { status: 400 });
  // Staff may only look at their own lab's slots.
  if (user.role === "STAFF" && user.labId !== labId) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const days = await getLabAvailability(labId);
  return NextResponse.json({ days }, { headers: { "Cache-Control": "no-store" } });
}
