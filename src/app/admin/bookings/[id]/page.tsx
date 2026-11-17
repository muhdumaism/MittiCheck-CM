import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser, ForbiddenError } from "@/lib/auth/session";
import { getBookingDetail } from "@/lib/queries/booking-detail";
import { BookingDetailPanel } from "@/components/admin/booking-detail-panel";
import { ErrorBox, PageHeader } from "@/components/ui/states";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("bookings") };
}

/** Direct link to one booking. Staff opening another lab's booking get a clear "no access" page (and no data). */
export default async function AdminBookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const t = await getTranslations();
  try {
    const detail = await getBookingDetail(id, user);
    if (!detail) notFound();
    return (
      <div className="max-w-2xl">
        <PageHeader title={detail.code} description={`${detail.farmer.name} · ${detail.lab.name}`} />
        <div className="rounded-[10px] border border-border bg-surface p-4 sm:p-6">
          <BookingDetailPanel detail={detail} />
        </div>
      </div>
    );
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return (
        <div className="max-w-xl" data-testid="forbidden">
          <ErrorBox title={t("errors.forbidden")} body={t("admin.bookings.otherLab")} />
        </div>
      );
    }
    throw err;
  }
}
