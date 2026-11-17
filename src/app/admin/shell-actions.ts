"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { LAB_COOKIE, requireUser } from "@/lib/auth/session";
import { runAction, type ActionResult } from "@/lib/action";

/** Admin lab switcher. Staff are always pinned to their own lab, so this is admin-only. */
export async function setLabScopeAction(labId: string): Promise<ActionResult> {
  return runAction(async () => {
    await requireUser(["ADMIN"]);
    const store = await cookies();
    if (labId === "all") store.delete(LAB_COOKIE);
    else {
      const lab = await prisma.lab.findUnique({ where: { id: labId } });
      if (lab) store.set(LAB_COOKIE, lab.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 90 });
    }
    revalidatePath("/admin", "layout");
    return undefined;
  });
}
