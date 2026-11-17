import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { OTP_MAX_ATTEMPTS, OTP_RESEND_COOLDOWN_MS, OTP_TTL_MS, issueOtp, verifyOtp } from "@/lib/auth/otp";

afterAll(async () => {
  await prisma.$disconnect();
});

const phone = () => `8${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;

describe("OTP", () => {
  it("stores only a hash, and verifies once", async () => {
    const p = phone();
    const res = await issueOtp(p);
    if (!res.ok) throw new Error("cooldown");
    const rec = await prisma.otpCode.findUniqueOrThrow({ where: { phone: p } });
    expect(rec.codeHash).not.toContain(res.code);
    expect(rec.codeHash).toHaveLength(64);
    expect(await verifyOtp(p, res.code)).toEqual({ ok: true });
    expect(await verifyOtp(p, res.code)).toMatchObject({ ok: false, reason: "NOT_FOUND" });
  });

  it("expires after 5 minutes", async () => {
    const p = phone();
    const t0 = new Date();
    const res = await issueOtp(p, t0);
    if (!res.ok) throw new Error("cooldown");
    expect(await verifyOtp(p, res.code, new Date(t0.getTime() + OTP_TTL_MS + 1000))).toMatchObject({ ok: false, reason: "EXPIRED" });
  });

  it("locks after 5 wrong attempts, even with the right code", async () => {
    const p = phone();
    const res = await issueOtp(p);
    if (!res.ok) throw new Error("cooldown");
    const wrong = res.code === "000000" ? "111111" : "000000";
    for (let i = 1; i < OTP_MAX_ATTEMPTS; i++) expect(await verifyOtp(p, wrong)).toMatchObject({ ok: false, reason: "INVALID", attemptsLeft: OTP_MAX_ATTEMPTS - i });
    expect(await verifyOtp(p, wrong)).toMatchObject({ ok: false, reason: "TOO_MANY_ATTEMPTS" });
    expect(await verifyOtp(p, res.code)).toMatchObject({ ok: false, reason: "TOO_MANY_ATTEMPTS" });
  });

  it("enforces a 30-second resend cooldown", async () => {
    const p = phone();
    const t0 = new Date();
    expect((await issueOtp(p, t0)).ok).toBe(true);
    const again = await issueOtp(p, new Date(t0.getTime() + 10_000));
    expect(again).toMatchObject({ ok: false, reason: "COOLDOWN", retryInSec: 20 });
    expect((await issueOtp(p, new Date(t0.getTime() + OTP_RESEND_COOLDOWN_MS))).ok).toBe(true);
  });
});
