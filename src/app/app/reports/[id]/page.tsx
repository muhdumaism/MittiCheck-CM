import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, Info } from "lucide-react";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getSoilRanges } from "@/lib/settings";
import { reportInclude } from "@/lib/reports";
import { qrSvg, verifyUrl } from "@/lib/qr";
import { PARAMETER_KEYS, rateParameter, toneFor, type SoilRatings, type SoilValues } from "@/lib/soil/ratings";
import type { RecommendationSet } from "@/lib/soil/recommendations";
import { ResultsTable } from "@/components/soil/results-table";
import { RecommendationsView } from "@/components/soil/recommendations-view";
import { ReportActions } from "@/components/soil/share-buttons";
import { TrendChartLazy as TrendChart } from "@/components/soil/trend-chart-lazy";
import { formatDate, formatDateTime } from "@/lib/utils";
import { ReportInsights } from "@/components/soilcare/report-insights";
import { PARAMETERS } from "@/lib/soilcare";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("reports");
  return { title: t("title") };
}

export default async function ReportDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(["FARMER"]);
  const [t, locale, ranges] = await Promise.all([getTranslations(), getLocale(), getSoilRanges()]);
  const report = await prisma.report.findFirst({ where: { id, publishedAt: { not: null }, booking: { farmerId: user.id } }, include: reportInclude });
  if (!report) notFound();

  const b = report.booking;
  const values = report.values as SoilValues;
  const recs = report.recommendations as unknown as RecommendationSet;
  const params_ = b.testType.parameters as string[];
  const vUrl = verifyUrl(report.verifyCode!);
  const qr = await qrSvg(vUrl);
  const latest = report.isCurrent ? null : await prisma.report.findFirst({ where: { bookingId: b.id, isCurrent: true, publishedAt: { not: null } }, select: { id: true } });

  const history = await prisma.report.findMany({
    where: { isCurrent: true, publishedAt: { not: null }, booking: { farmId: b.farmId, farmerId: user.id } },
    orderBy: { publishedAt: "asc" },
    select: { id: true, values: true, publishedAt: true },
  });

  const ratings = report.ratings as SoilRatings;
  const guideLinks = Object.fromEntries(PARAMETERS.filter((p) => p.appKey).map((p) => [p.appKey, `/guide/${p.slug}`]));
  const counts = { low: 0, medium: 0, ok: 0 };
  for (const k of PARAMETER_KEYS) if (typeof values[k] === "number") counts[toneFor(k, ratings[k] ?? rateParameter(k, values[k]!, ranges), ranges)]++;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/app/reports" className="inline-flex min-h-12 items-center gap-1.5 self-start text-sm font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {t("reports.title")}
      </Link>

      {latest && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-medium/30 bg-medium-bg px-4 py-3 text-sm text-ink">
          <span className="flex items-center gap-2">
            <Info className="size-4 text-medium" aria-hidden /> {t("reports.olderVersion")}
          </span>
          <Link href={`/app/reports/${latest.id}`} className="font-semibold text-primary-ink underline underline-offset-4">
            {t("reports.seeLatest")}
          </Link>
        </div>
      )}

      <header className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-accent">
          {b.code} · {t("reports.version", { version: report.version })}
        </p>
        <h1 className="text-xl font-bold text-ink sm:text-2xl">{t("reports.for", { farm: b.farm.label, village: b.farm.village })}</h1>
        <p className="text-ink-2">
          {b.slot.lab.name} · {t("reports.published", { date: formatDate(report.publishedAt!, locale) })}
        </p>
        <p className="mt-1 text-sm font-semibold text-ink">{t("reports.summaryLine", counts)}</p>
      </header>

      <ReportActions
        pdfUrl={`/api/reports/${report.id}/pdf`}
        verifyUrl={vUrl}
        title={t("pdf.title")}
        shareText={t("reports.shareText", { lab: b.slot.lab.name, url: vUrl })}
      />

      <section aria-labelledby="results" className="flex flex-col gap-3">
        <h2 id="results" className="text-lg font-bold text-ink">
          {t("reports.results")}
        </h2>
        <ResultsTable values={values} params={params_} ranges={ranges} ratings={ratings} guideLinks={guideLinks} />
      </section>

      <section aria-labelledby="advice" className="flex flex-col gap-3">
        <h2 id="advice" className="text-lg font-bold text-ink">
          {t("reports.advice")}
        </h2>
        <RecommendationsView recs={recs} crop={b.plannedCrop} />
      </section>

      <ReportInsights values={values} crop={b.plannedCrop} state={b.farmer.state} ranges={ranges} />

      {history.length > 1 && (
        <section aria-labelledby="trend" className="flex flex-col gap-3 rounded-[10px] border border-border bg-surface p-4 sm:p-5">
          <div>
            <h2 id="trend" className="text-lg font-bold text-ink">
              {t("reports.trend")}
            </h2>
            <p className="text-sm text-ink-2">{t("reports.trendHint", { farm: b.farm.label })}</p>
          </div>
          <TrendChart
            ranges={ranges}
            params={PARAMETER_KEYS.filter((k) => k !== "ec")}
            points={history.map((h) => ({ label: formatDate(h.publishedAt!, locale, { month: "short", year: "numeric" }), values: h.values as Record<string, number> }))}
          />
        </section>
      )}

      <section aria-labelledby="details" className="grid gap-4 rounded-[10px] border border-border bg-surface p-4 sm:grid-cols-[1fr_auto] sm:p-5">
        <div>
          <h2 id="details" className="mb-3 text-base font-semibold text-ink">
            {t("reports.sample")}
          </h2>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm min-[420px]:grid-cols-2">
            <Row label={t("reports.farmer")} value={b.farmer.name} />
            <Row label={t("reports.survey")} value={b.farm.surveyNumber ?? "—"} />
            <Row label={t("reports.area")} value={t("common.acres", { value: b.farm.areaAcres })} />
            <Row label={t("reports.crop")} value={t(`crops.${b.plannedCrop}`)} />
            <Row label={t("reports.sampleCode")} value={b.sample?.sampleCode ?? "—"} />
            <Row label={t("reports.collected")} value={b.sample ? formatDateTime(b.sample.collectedAt, locale) : "—"} />
            <Row label={t("reports.lab")} value={b.slot.lab.name} />
            {report.verifiedBy && <Row label={t("pdf.verifiedBy")} value={report.verifiedBy.name} />}
          </dl>
          {report.remarks && (
            <p className="mt-3 text-sm text-ink-2">
              <span className="font-semibold text-ink">{t("reports.remarks")}:</span> {report.remarks}
            </p>
          )}
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-center sm:text-center">
          <div className="w-32 rounded-[8px] border border-border bg-white p-1.5" role="img" aria-label={t("reports.verifyLink")} dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="max-w-[12rem] text-xs text-ink-2">{t("reports.verifyHint")}</p>
          <Link href={`/verify/${report.verifyCode}`} className="tnum inline-flex min-h-11 items-center text-sm font-semibold text-primary-ink underline underline-offset-4">
            {report.verifyCode}
          </Link>
        </div>
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{label}</dt>
      <dd className="tnum text-ink">{value}</dd>
    </div>
  );
}
