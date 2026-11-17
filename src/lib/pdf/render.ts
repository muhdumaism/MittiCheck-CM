import { createElement } from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import type { FullReport } from "@/lib/reports";
import { getTranslator } from "@/i18n/translator";
import { getReportFooter, getSoilRanges } from "@/lib/settings";
import { qrPngDataUrl, verifyUrl } from "@/lib/qr";
import { ReportPdf } from "./report-pdf";

/** Renders a published report as PDF in the farmer's chosen language. */
export async function renderReportPdf(report: FullReport): Promise<Buffer> {
  const locale = report.booking.farmer.language;
  const [{ t, locale: l }, ranges, footers] = await Promise.all([getTranslator(locale), getSoilRanges(), getReportFooter()]);
  const url = verifyUrl(report.verifyCode ?? "");
  const qrDataUrl = await qrPngDataUrl(url, 300);
  const footerText = footers[l] || t("pdf.footerDefault");
  const el = createElement(ReportPdf, { report, ranges, t, locale: l, qrDataUrl, verifyUrl: url, footerText }) as unknown as ReactElement<DocumentProps>;
  return renderToBuffer(el);
}
