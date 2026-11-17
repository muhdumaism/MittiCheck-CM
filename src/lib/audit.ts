import { prisma } from "@/lib/db";

export async function audit(actorId: string | null, action: string, entity: string, entityId?: string | null, details?: Record<string, unknown>) {
  await prisma.auditLog.create({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: { actorId, action, entity, entityId: entityId ?? null, details: (details ?? undefined) as any },
  });
}
