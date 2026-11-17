import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "mc_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type Role = "FARMER" | "STAFF" | "ADMIN";
export interface SessionPayload {
  sub: string;
  role: Role;
}

function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return new TextEncoder().encode(s);
}

export async function signSession(p: SessionPayload): Promise<string> {
  return new SignJWT({ role: p.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    const role = payload.role;
    if (typeof payload.sub !== "string" || (role !== "FARMER" && role !== "STAFF" && role !== "ADMIN")) return null;
    return { sub: payload.sub, role };
  } catch {
    return null;
  }
}
