import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser, getLabScope } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { farmerScopeWhere } from "@/lib/queries/scope";

export const dynamic = "force-dynamic";

/** Command palette search: bookings by code, farmers by phone or name, limited to the caller's lab scope. */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "STAFF" && user.role !== "ADMIN")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ bookings: [], farmers: [] });
  const labId = await getLabScope(user);
  const digits = q.replace(/\D/g, "");

  const [bookings, farmers] = await Promise.all([
    prisma.booking.findMany({
      where: {
        ...(labId ? { slot: { labId } } : {}),
        OR: [{ code: { contains: q.toUpperCase() } }, ...(digits.length >= 4 ? [{ farmer: { phone: { contains: digits } } }] : []), { farmer: { name: { contains: q } } }],
      },
      include: { farmer: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.user.findMany({
      where: {
        AND: [await farmerScopeWhere(labId), { OR: [{ name: { contains: q } }, ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []), { village: { contains: q } }] }],
      },
      select: { id: true, name: true, phone: true, village: true },
      take: 6,
    }),
  ]);

  return NextResponse.json({
    bookings: bookings.map((b) => ({ id: b.id, code: b.code, farmer: b.farmer.name, status: b.status })),
    farmers,
  });
}
