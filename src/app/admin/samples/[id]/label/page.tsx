import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { requirePageUser, assertLabAccess, ForbiddenError } from "@/lib/auth/session";
import { getSampleForLabel } from "@/lib/samples";
import { qrSvg } from "@/lib/qr";
import { buttonVariants } from "@/components/ui/button";
import { ErrorBox } from "@/components/ui/states";
import { formatDateTime } from "@/lib/utils";
import { PrintButton } from "./print-button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.checkin");
  return { title: t("labelTitle") };
}

/** Printable sample label (fits a 100 × 60 mm sticker; prints on A4 too). */
export default async function SampleLabel({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ print?: string }> }) {
  const { id } = await params;
  const { print } = await searchParams;
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const sample = await getSampleForLabel(id);
  if (!sample) notFound();
  try {
    assertLabAccess(user, sample.booking.slot.labId);
  } catch (err) {
    if (err instanceof ForbiddenError) return <ErrorBox title={t("errors.forbidden")} body={t("admin.bookings.otherLab")} />;
    throw err;
  }
  const b = sample.booking;
  const qr = await qrSvg(`${sample.sampleCode}|${b.code}`);

  return (
    <div className="flex flex-col gap-5">
      <div className="no-print flex flex-wrap items-center gap-2">
        <Link href={`/admin/checkin`} className={buttonVariants({ variant: "ghost" })}>
          <ArrowLeft aria-hidden /> {t("admin.nav.checkin")}
        </Link>
        <PrintButton auto={print === "1"} />
        <Link href={`/admin/results/${b.id}`} className={buttonVariants({ variant: "secondary" })}>
          {t("admin.results.enter")}
        </Link>
      </div>
      <style>{`@media print { @page { size: 100mm 60mm; margin: 3mm; } header, aside, nav { display: none !important; } main { padding: 0 !important; } }`}</style>
      <div className="w-[100mm] max-w-full rounded-[6px] border-2 border-dashed border-border-strong bg-white p-[3mm] text-black print:border-0 print:p-0">
        <div className="flex gap-[3mm]">
          <div className="w-[26mm] shrink-0 [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label={sample.sampleCode} dangerouslySetInnerHTML={{ __html: qr }} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-[9pt] font-semibold uppercase tracking-wide">{b.slot.lab.code} · {t("admin.checkin.sample")}</p>
            <p className="tnum text-[15pt] font-bold leading-tight">{sample.sampleCode}</p>
            <p className="tnum text-[10pt] font-semibold">{b.code}</p>
            <p className="mt-[1mm] truncate text-[10pt] font-semibold">{b.farmer.name}</p>
            <p className="truncate text-[8.5pt]">
              {b.farm.label} · {b.farm.village} {b.farm.surveyNumber ? `· ${b.farm.surveyNumber}` : ""}
            </p>
            <p className="truncate text-[8.5pt]">{locale === "hi" ? b.testType.nameHi : b.testType.name}</p>
            <p className="tnum text-[8pt]">
              {formatDateTime(sample.collectedAt, locale)} · {sample.depthCm} cm · {t(`admin.checkin.conditions.${sample.condition}`)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
