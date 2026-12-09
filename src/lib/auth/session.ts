import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role, User } from "@prisma/client";
import { prisma } from "@/lib/db";
import { LOCALE_COOKIE } from "@/i18n/locales";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "./jwt";

export const LAB_COOKIE = "mc_lab";

export class ForbiddenError extends Error {
  constructor() {
    super("FORBIDDEN");
    this.name = "ForbiddenError";
  }
}

export class UnauthenticatedError extends Error {
  constructor() {
    super("UNAUTHENTICATED");
    this.name = "UnauthenticatedError";
  }
}

export type CurrentUser = User & { labId: string | null };

export async function createSession(user: Pick<User, "id" | "role" | "language">) {
  const store = await cookies();
  const secure = process.env.NODE_ENV === "production" && !process.env.E2E;
  store.set(SESSION_COOKIE, await signSession({ sub: user.id, role: user.role }), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  store.set(LOCALE_COOKIE, user.language, { sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(LAB_COOKIE);
}

/** The signed-in, active user (re-read from the DB every request so deactivation and role changes apply immediately). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const store = await cookies();
  const session = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await prisma.user.findUnique({ where: { id: session.sub }, include: { staffLabs: true } });
  if (!user || !user.isActive) return null;
  // The role is also baked into the cookie (the middleware routes on it). If an admin changed this
  // user's role since they logged in, the cookie is stale: treat it as signed out so they log in
  // again and get a fresh one, instead of bouncing between /app and /admin forever.
  if (user.role !== session.role) return null;
  const { staffLabs, ...rest } = user;
  return { ...rest, labId: staffLabs[0]?.labId ?? null };
});

/** For pages: redirect to login when signed out; 403 when the role is wrong. */
export async function requirePageUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect(user.role === "FARMER" ? "/app" : "/admin");
  if (user.role === "FARMER" && !user.name) redirect("/login?step=profile");
  return user;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function requireUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthenticatedError();
  if (roles && !roles.includes(user.role)) throw new ForbiddenError();
  return user;
}

/**
 * Lab scope for the admin panel. Staff are pinned to their own lab whatever
 * they request; admins may pick one lab with the lab switcher (cookie) or see all.
 */
export async function getLabScope(user: CurrentUser): Promise<string | null> {
  if (user.role === "STAFF") {
    if (!user.labId) throw new ForbiddenError();
    return user.labId;
  }
  if (user.role === "ADMIN") {
    const store = await cookies();
    const lab = store.get(LAB_COOKIE)?.value;
    return lab && lab !== "all" ? lab : null;
  }
  throw new ForbiddenError();
}

/** Throws unless the user may act on data that belongs to `labId`. */
export function assertLabAccess(user: CurrentUser, labId: string) {
  if (user.role === "ADMIN") return;
  if (user.role === "STAFF" && user.labId === labId) return;
  throw new ForbiddenError();
}
