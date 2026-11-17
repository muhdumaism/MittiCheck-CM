import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Svg, Rect, Text, View } from "@react-pdf/renderer";
import type { FullReport } from "@/lib/reports";
import type { TFn } from "@/i18n/translator";
import { PARAMETER_KEYS, formatValue, rateParameter, toneFor, type SoilRanges, type SoilRatings, type SoilValues, type Tone } from "@/lib/soil/ratings";
import type { RecommendationSet } from "@/lib/soil/recommendations";
import { formatDate, formatDateTime } from "@/lib/utils";

const FONT_DIR = path.join(process.cwd(), "node_modules", "@fontsource");
let fontsRegistered = false;

/** Manrope for Latin text with Noto Sans Devanagari as the fallback, so Hindi renders correctly (both embedded). */
function registerFonts() {
  if (fontsRegistered) return;
  Font.register({
    family: "Manrope",
    fonts: [
      { src: path.join(FONT_DIR, "manrope/files/manrope-latin-400-normal.woff"), fontWeight: 400 },
      { src: path.join(FONT_DIR, "manrope/files/manrope-latin-700-normal.woff"), fontWeight: 700 },
    ],
  });
  Font.register({
    family: "NotoDeva",
    fonts: [
      { src: path.join(FONT_DIR, "noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff"), fontWeight: 400 },
      { src: path.join(FONT_DIR, "noto-sans-devanagari/files/noto-sans-devanagari-devanagari-700-normal.woff"), fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

const INK = "#1F1B16";
const INK2 = "#5C544A";
const LINE = "#CFC6B8";
const TONE_FILL: Record<Tone, string> = { low: "#FDECEA", medium: "#FEF3E2", ok: "#E7F3E9" };
const TONE_INK: Record<Tone, string> = { low: "#B42318", medium: "#B54708", ok: "#2F6B3A" };
/** Greyscale-safe pattern: number of filled cells (1 = needs attention, 2 = watch, 3 = fine). */
const TONE_CELLS: Record<Tone, number> = { low: 1, medium: 2, ok: 3 };

const s = StyleSheet.create({
  page: { paddingTop: 24, paddingBottom: 60, paddingHorizontal: 32, fontSize: 8.8, color: INK, fontFamily: ["Manrope", "NotoDeva"] as unknown as string, lineHeight: 1.32 },
  header: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1.5, borderBottomColor: INK, paddingBottom: 8, marginBottom: 8 },
  labName: { fontSize: 13, fontWeight: 700, lineHeight: 1.6, marginBottom: 1 },
  muted: { color: INK2 },
  title: { fontSize: 14, fontWeight: 700, marginTop: 6, marginBottom: 2, lineHeight: 1.6 },
  qrBox: { alignItems: "center", width: 86 },
  qr: { width: 76, height: 76 },
  blockRow: { flexDirection: "row", gap: 10, marginBottom: 8 },
  block: { flex: 1, borderWidth: 0.75, borderColor: LINE, borderRadius: 4, paddingVertical: 6, paddingHorizontal: 8 },
  blockTitle: { fontSize: 8, fontWeight: 700, textTransform: "uppercase", color: INK2, marginBottom: 4, letterSpacing: 0.4 },
  kv: { flexDirection: "row", marginBottom: 1.5 },
  k: { width: 78, color: INK2 },
  v: { flex: 1, fontWeight: 700 },
  table: { borderWidth: 0.75, borderColor: LINE, borderRadius: 4, marginBottom: 8 },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: LINE, alignItems: "center", minHeight: 16 },
  th: { fontSize: 7.5, fontWeight: 700, color: INK2, textTransform: "uppercase", paddingVertical: 3, paddingHorizontal: 6 },
  td: { paddingVertical: 2, paddingHorizontal: 6 },
  cParam: { width: "34%" },
  cValue: { width: "13%", textAlign: "right" },
  cUnit: { width: "10%" },
  cRating: { width: "25%", flexDirection: "row", alignItems: "center", gap: 4 },
  cNormal: { width: "18%" },
  sectionTitle: { fontSize: 10.5, fontWeight: 700, marginBottom: 4, marginTop: 2 },
  rec: { flexDirection: "row", marginBottom: 2 },
  recNum: { width: 14, fontWeight: 700 },
  recText: { flex: 1 },
  legend: { flexDirection: "row", gap: 12, marginBottom: 8, color: INK2, fontSize: 7.5 },
  footer: { position: "absolute", bottom: 18, left: 32, right: 32, borderTopWidth: 0.75, borderTopColor: LINE, paddingTop: 6, fontSize: 7.5, color: INK2 },
  footerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
});

/** The embedded fonts have no ≥ or subscript digits; swap in plain equivalents for print. */
function pdfText(s: string): string {
  return s.replace(/≥\s?/g, ">= ").replace(/≤\s?/g, "<= ").replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
}

function Cells({ tone }: { tone: Tone }) {
  const n = TONE_CELLS[tone];
  return (
    <Svg width={22} height={7}>
      {[0, 1, 2].map((i) => (
        <Rect key={i} x={i * 7.5} y={0} width={6} height={7} fill={i < n ? TONE_INK[tone] : "#FFFFFF"} stroke={TONE_INK[tone]} strokeWidth={0.75} />
      ))}
    </Svg>
  );
}

export interface ReportPdfProps {
  report: FullReport;
  ranges: SoilRanges;
  t: TFn;
  locale: string;
  qrDataUrl: string;
  verifyUrl: string;
  footerText: string;
}

export function ReportPdf({ report, ranges, t, locale, qrDataUrl, verifyUrl, footerText }: ReportPdfProps) {
  registerFonts();
  const b = report.booking;
  const lab = b.slot.lab;
  const values = report.values as SoilValues;
  const ratings = (report.ratings ?? {}) as SoilRatings;
  const recs = report.recommendations as unknown as RecommendationSet;
  const params = (b.testType.parameters as string[]) ?? PARAMETER_KEYS;
  const keys = PARAMETER_KEYS.filter((k) => params.includes(k) && typeof values[k] === "number");
  const rec = (key: string, p: Record<string, string | number>) => pdfText(t(`recs.${key}`, { ...p, ...(typeof p.crop === "string" ? { crop: t(`crops.${p.crop}`) } : {}) }));
  const testName = locale === "hi" ? b.testType.nameHi : b.testType.name;

  return (
    <Document title={`${t("pdf.title")} ${b.code}`} author={lab.name} subject={t("pdf.title")} language={locale}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={s.labName}>{lab.name}</Text>
            <Text style={s.muted}>{lab.address}</Text>
            <Text style={s.muted}>
              {t("pdf.contact")}: {lab.phone}
            </Text>
            <Text style={s.title}>
              {t("pdf.title")} · {testName}
            </Text>
            <Text>
              {t("pdf.reportNo")} <Text style={{ fontWeight: 700 }}>{`${b.code}/${report.verifyCode}`}</Text>
            </Text>
          </View>
          <View style={s.qrBox}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={qrDataUrl} style={s.qr} />
            <Text style={{ fontSize: 7, textAlign: "center", color: INK2 }}>{t("pdf.verify")}</Text>
            <Text style={{ fontSize: 6.5, textAlign: "center", color: INK2 }}>{verifyUrl.replace(/^https?:\/\//, "")}</Text>
          </View>
        </View>

        <View style={s.blockRow}>
          <View style={s.block}>
            <Text style={s.blockTitle}>{t("pdf.farmerFarm")}</Text>
            <KV k={t("reports.farmer")} v={b.farmer.name} />
            <KV k={t("profile.village")} v={`${b.farm.village}${b.farmer.district ? `, ${b.farmer.district}` : ""}`} />
            <KV k={t("reports.survey")} v={b.farm.surveyNumber ?? "—"} />
            <KV k={t("reports.area")} v={t("common.acres", { value: b.farm.areaAcres })} />
            <KV k={t("reports.crop")} v={t(`crops.${b.plannedCrop}`)} />
          </View>
          <View style={s.block}>
            <Text style={s.blockTitle}>{t("pdf.sampleBlock")}</Text>
            <KV k={t("reports.sampleCode")} v={b.sample?.sampleCode ?? "—"} />
            <KV k={t("reports.collected")} v={b.sample ? formatDateTime(b.sample.collectedAt, locale) : "—"} />
            <KV k={t("pdf.testDate")} v={formatDate(report.publishedAt ?? new Date(), locale)} />
            <KV k={t("farms.irrigation")} v={t(`irrigation.${b.farm.irrigation}`)} />
            <KV k={t("bookings.code")} v={b.code} />
          </View>
        </View>

        <View style={s.legend}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
            <Cells tone="low" />
            <Text>{t("ratings.low")} / {t("ratings.deficient")}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
            <Cells tone="medium" />
            <Text>{t("ratings.medium")}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
            <Cells tone="ok" />
            <Text>{t("ratings.high")} / {t("ratings.sufficient")}</Text>
          </View>
        </View>

        <View style={s.table}>
          <View style={[s.tr, { backgroundColor: "#F2EDE4" }]} fixed>
            <Text style={[s.th, s.cParam]}>{t("reports.parameter")}</Text>
            <Text style={[s.th, s.cValue]}>{t("reports.value")}</Text>
            <Text style={[s.th, s.cUnit]}> </Text>
            <Text style={[s.th, s.cRating]}>{t("reports.rating")}</Text>
            <Text style={[s.th, s.cNormal]}>{t("reports.normal")}</Text>
          </View>
          {keys.map((k, i) => {
            const v = values[k] as number;
            const rating = ratings[k] ?? rateParameter(k, v, ranges);
            const tone = toneFor(k, rating, ranges);
            return (
              <View key={k} style={[s.tr, i === keys.length - 1 ? { borderBottomWidth: 0 } : {}]} wrap={false}>
                <Text style={[s.td, s.cParam]}>{t(`params.${k}`)}</Text>
                <Text style={[s.td, s.cValue, { fontWeight: 700 }]}>{formatValue(k, v, ranges)}</Text>
                <Text style={[s.td, s.cUnit, s.muted]}>{ranges[k].unit}</Text>
                <View style={[s.td, s.cRating]}>
                  <Cells tone={tone} />
                  <Text style={{ fontWeight: 700, backgroundColor: TONE_FILL[tone], paddingHorizontal: 3 }}>{t(`ratings.${rating}`)}</Text>
                </View>
                <Text style={[s.td, s.cNormal, s.muted]}>{pdfText(`${ranges[k].normal} ${ranges[k].unit}`)}</Text>
              </View>
            );
          })}
        </View>

        <Text style={s.sectionTitle}>{t("reports.doNow", { crop: t(`crops.${b.plannedCrop}`) })}</Text>
        {recs.now.length === 0 && <Text style={s.muted}>—</Text>}
        {recs.now.map((r, i) => (
          <View key={r.id} style={s.rec} wrap={false}>
            <Text style={s.recNum}>{i + 1}.</Text>
            <Text style={s.recText}>{rec(r.key, r.params)}</Text>
          </View>
        ))}
        <Text style={[s.sectionTitle, { marginTop: 6 }]}>{t("reports.nextSeason")}</Text>
        {recs.next.map((r, i) => (
          <View key={r.id} style={s.rec} wrap={false}>
            <Text style={s.recNum}>{i + 1}.</Text>
            <Text style={s.recText}>{rec(r.key, r.params)}</Text>
          </View>
        ))}
        {report.remarks && (
          <Text style={{ marginTop: 6 }}>
            <Text style={{ fontWeight: 700 }}>{t("reports.remarks")}: </Text>
            {report.remarks}
          </Text>
        )}

        <View style={s.footer} fixed>
          <View style={s.footerRow}>
            <Text>
              {t("pdf.verifiedBy")}: <Text style={{ color: INK, fontWeight: 700 }}>{report.verifiedBy?.name ?? "—"}</Text>
            </Text>
            <Text>
              {t("pdf.publishedOn")}: <Text style={{ color: INK, fontWeight: 700 }}>{report.publishedAt ? formatDate(report.publishedAt, locale) : "—"}</Text>
            </Text>
            <Text>
              {t("pdf.version")}: <Text style={{ color: INK, fontWeight: 700 }}>{String(report.version)}</Text>
            </Text>
          </View>
          <Text>{footerText}</Text>
        </View>
      </Page>
    </Document>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <View style={s.kv}>
      <Text style={s.k}>{k}</Text>
      <Text style={s.v}>{v}</Text>
    </View>
  );
}
