import { getTranslations } from "next-intl/server";
import { requirePageUser, getLabScope } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const t = await getTranslations();
  const labScope = await getLabScope(user);
  const labs = user.role === "ADMIN" ? await prisma.lab.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }) : [];
  const ownLab = user.labId ? await prisma.lab.findUnique({ where: { id: user.labId }, select: { name: true } }) : null;

  return (
    <AdminShell
      user={{ name: user.name, role: user.role }}
      labs={labs}
      labScope={labScope}
      labName={ownLab?.name ?? null}
      appName={t("meta.appName")}
    >
      {children}
    </AdminShell>
  );
}
