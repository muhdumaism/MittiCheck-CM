import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 30 * 1000;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

/** OTPs are never stored in plain text: HMAC-SHA256(secret, phone:code). */
export function hashOtp(phone: string, code: string): string {
  return createHmac("sha256", secret()).update(`${phone}:${code}`).digest("hex");
}

export type IssueResult = { ok: true; code: string } | { ok: false; reason: "COOLDOWN"; retryInSec: number };

export async function issueOtp(phone: string, now: Date = new Date()): Promise<IssueResult> {
  const existing = await prisma.otpCode.findUnique({ where: { phone } });
  if (existing) {
    const elapsed = now.getTime() - existing.lastSentAt.getTime();
    if (elapsed < OTP_RESEND_COOLDOWN_MS) {
      return { ok: false, reason: "COOLDOWN", retryInSec: Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000) };
    }
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const data = { codeHash: hashOtp(phone, code), expiresAt: new Date(now.getTime() + OTP_TTL_MS), attempts: 0, lastSentAt: now };
  await prisma.otpCode.upsert({ where: { phone }, create: { phone, ...data }, update: data });
  return { ok: true, code };
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: "NOT_FOUND" | "EXPIRED" | "TOO_MANY_ATTEMPTS" | "INVALID"; attemptsLeft?: number };

export async function verifyOtp(phone: string, code: string, now: Date = new Date()): Promise<VerifyResult> {
  const rec = await prisma.otpCode.findUnique({ where: { phone } });
  if (!rec) return { ok: false, reason: "NOT_FOUND" };
  if (rec.expiresAt.getTime() < now.getTime()) return { ok: false, reason: "EXPIRED" };
  if (rec.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, reason: "TOO_MANY_ATTEMPTS" };

  // Count the attempt before comparing so parallel guesses can't exceed the limit.
  const updated = await prisma.otpCode.updateMany({
    where: { phone, attempts: { lt: OTP_MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (updated.count === 0) return { ok: false, reason: "TOO_MANY_ATTEMPTS" };

  const a = Buffer.from(rec.codeHash, "hex");
  const b = Buffer.from(hashOtp(phone, code), "hex");
  if (a.length === b.length && timingSafeEqual(a, b)) {
    await prisma.otpCode.delete({ where: { phone } }).catch(() => undefined);
    return { ok: true };
  }
  const attemptsLeft = OTP_MAX_ATTEMPTS - (rec.attempts + 1);
  return attemptsLeft <= 0 ? { ok: false, reason: "TOO_MANY_ATTEMPTS" } : { ok: false, reason: "INVALID", attemptsLeft };
}
