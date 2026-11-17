import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { requirePageUser, ForbiddenError } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getSoilRanges } from "@/lib/settings";
import { PARAMETER_KEYS, type SoilValues } from "@/lib/soil/ratings";
import { ErrorBox } from "@/components/ui/states";
import { formatDateTime } from "@/lib/utils";
import { ResultEntryForm } from "./result-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("results") };
}

export default async function ResultEntryPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const [t, locale, ranges] = await Promise.all([getTranslations(), getLocale(), getSoilRanges()]);
  const b = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { farmer: true, farm: true, testType: true, sample: true, slot: { include: { lab: true } }, reports: { orderBy: { version: "desc" } } },
  });
  if (!b) notFound();
  try {
    if (user.role === "STAFF" && user.labId !== b.slot.labId) throw new ForbiddenError();
  } catch {
    return <ErrorBox title={t("errors.forbidden")} body={t("admin.bookings.otherLab")} />;
  }
  if (!b.sample || !["SAMPLE_COLLECTED", "IN_TESTING", "REPORT_READY"].includes(b.status)) {
    return <ErrorBox title={t("admin.results.notReady")} body={t("admin.results.notReadyBody")} />;
  }

  const draft = b.reports.find((r) => !r.publishedAt);
  const current = b.reports.find((r) => r.isCurrent && r.publishedAt);
  const initial = ((draft ?? current)?.values ?? {}) as SoilValues;
  const params_ = PARAMETER_KEYS.filter((k) => (b.testType.parameters as string[]).includes(k));

  return (
    <ResultEntryForm
      key={b.id}
      bookingId={b.id}
      params={params_}
      ranges={ranges}
      initialValues={Object.fromEntries(params_.map((k) => [k, initial[k] !== undefined ? String(initial[k]) : ""]))}
      initialRemarks={(draft ?? current)?.remarks ?? ""}
      plannedCrop={b.plannedCrop}
      header={{
        code: b.code,
        sampleCode: b.sample.sampleCode,
        farmer: b.farmer.name,
        farm: `${b.farm.label}, ${b.farm.village}`,
        test: locale === "hi" ? b.testType.nameHi : b.testType.name,
        collected: formatDateTime(b.sample.collectedAt, locale),
        lab: b.slot.lab.name,
      }}
      published={current ? { version: current.version, reportId: current.id } : null}
      draftSavedAt={draft ? draft.updatedAt.toISOString() : null}
    />
  );
}
