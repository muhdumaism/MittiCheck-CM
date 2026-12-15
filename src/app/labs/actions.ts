"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { runAction, UserFacingError, type ActionResult } from "@/lib/action";
import { audit } from "@/lib/audit";
import { getDirectoryLab } from "@/lib/soilcare";

/** Letters-only short code (2–5 A–Z) from the district or state, made unique against existing labs. */
async function uniqueCode(base: string) {
  const letters = base.toUpperCase().replace(/[^A-Z]/g, "");
  const stem = (letters.slice(0, 3) || "LAB").padEnd(3, "X");
  const taken = new Set((await prisma.lab.findMany({ select: { code: true } })).map((l) => l.code));
  if (!taken.has(stem)) return stem;
  for (const a of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") if (!taken.has(stem + a)) return stem + a;
  for (const a of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") for (const b of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") if (!taken.has(stem + a + b)) return stem + a + b;
  throw new UserFacingError("codeTaken");
}

/**
 * Admin: turn a lab from the India lab directory into a bookable MittiCheck lab.
 * Only published details are copied; opening hours default to 09:30–17:30 (the directory doesn't
 * publish them) and should be confirmed with the lab. Slots are created separately.
 */
export async function addDirectoryLabAction(directoryId: string): Promise<ActionResult<{ id: string; code: string }>> {
  return runAction(async () => {
    const user = await requireUser(["ADMIN"]);
    const d = getDirectoryLab(directoryId);
    if (!d) throw new UserFacingError("unexpected");
    const existing = await prisma.lab.findFirst({ where: { directoryId: d.id } });
    if (existing) return { id: existing.id, code: existing.code };
    const code = await uniqueCode(d.district ?? d.state);
    const lab = await prisma.lab.create({
      data: {
        name: d.name.slice(0, 120),
        code,
        directoryId: d.id,
        address: (d.address ?? [d.city, d.district, d.state].filter(Boolean).join(", ")).slice(0, 200),
        district: d.district ?? d.state,
        state: d.state,
        phone: (d.phone ?? "").split(",")[0].trim(),
        openTime: "09:30",
        closeTime: "17:30",
        isActive: true,
      },
    });
    await audit(user.id, "lab.addFromDirectory", "Lab", lab.id, { directoryId: d.id, code });
    revalidatePath("/labs", "layout");
    revalidatePath("/admin/labs");
    return { id: lab.id, code };
  });
}
