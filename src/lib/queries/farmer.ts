import "server-only";
import { prisma } from "@/lib/db";
import { ACTIVE_STATUSES } from "@/lib/booking/rules";

export const bookingListInclude = {
  farm: true,
  testType: true,
  slot: { include: { lab: true } },
  events: { orderBy: { createdAt: "asc" as const } },
  reports: { where: { isCurrent: true, publishedAt: { not: null } }, select: { id: true } },
};

export async function getFarmerHome(userId: string) {
  const [upcoming, latestReport, notifications, activeCount] = await Promise.all([
    prisma.booking.findFirst({
      where: { farmerId: userId, status: { in: ACTIVE_STATUSES } },
      include: bookingListInclude,
      orderBy: { slot: { startsAt: "asc" } },
    }),
    prisma.report.findFirst({
      where: { isCurrent: true, publishedAt: { not: null }, booking: { farmerId: userId } },
      include: { booking: { include: { farm: true, slot: { include: { lab: true } } } } },
      orderBy: { publishedAt: "desc" },
    }),
    prisma.notification.findMany({ where: { userId, readAt: null }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.booking.count({ where: { farmerId: userId, status: { in: ACTIVE_STATUSES } } }),
  ]);
  return { upcoming, latestReport, notifications, activeCount };
}
