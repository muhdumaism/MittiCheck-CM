import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { localizeNotification } from "@/lib/notification-text";
import { Bell } from "lucide-react";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { NotificationList } from "@/components/farmer/notification-list";
import { MarkAllRead } from "./mark-all";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notificationsUi");
  return { title: t("title") };
}

export default async function NotificationsPage() {
  const user = await requirePageUser(["FARMER"]);
  const [t, tAll, locale] = await Promise.all([getTranslations("notificationsUi"), getTranslations(), getLocale()]);
  const items = (await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 })).map((n) => localizeNotification(n, tAll, locale));
  const unread = items.filter((n) => !n.readAt).length;
  return (
    <div>
      <PageHeader title={t("title")} actions={unread > 0 ? <MarkAllRead /> : undefined} />
      {items.length === 0 ? (
        <EmptyState icon={Bell} title={t("empty")} body={t("emptyBody")} />
      ) : (
        <NotificationList items={items.map((n) => ({ id: n.id, title: n.title, body: n.body, link: n.link, createdAt: n.createdAt.toISOString(), readAt: n.readAt?.toISOString() ?? null }))} />
      )}
    </div>
  );
}
