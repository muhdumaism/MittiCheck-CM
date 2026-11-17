import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/jwt";

/** Admin-panel sections that only ADMIN may open (staff are bounced to the dashboard). */
const ADMIN_ONLY = ["/admin/labs", "/admin/staff", "/admin/test-types", "/admin/ratings", "/admin/audit"];

/**
 * Coarse, fast role gate. Every page, server action and route handler still
 * re-checks the user (and lab scope) against the database.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const isApi = pathname.startsWith("/api/");

  const deny = (status: 401 | 403, to: string) => {
    if (isApi) return NextResponse.json({ error: status === 401 ? "unauthenticated" : "forbidden" }, { status });
    const url = req.nextUrl.clone();
    url.pathname = to;
    url.search = status === 401 ? `?next=${encodeURIComponent(pathname + search)}` : "";
    return NextResponse.redirect(url);
  };

  if (pathname === "/app" || pathname.startsWith("/app/")) {
    if (!session) return deny(401, "/login");
    if (session.role !== "FARMER") return deny(403, "/admin");
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/")) {
    if (!session) return deny(401, "/login");
    if (session.role === "FARMER") return deny(403, "/app");
    if (session.role !== "ADMIN" && ADMIN_ONLY.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return deny(403, "/admin");
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/admin/:path*", "/api/admin/:path*"],
};
