"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Download, Link2, Share2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

/** Download PDF, Web Share (falls back to WhatsApp), copy verification link. */
export function ReportActions({ pdfUrl, verifyUrl, shareText, title }: { pdfUrl: string; verifyUrl: string; shareText: string; title: string }) {
  const t = useTranslations("reports");

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text: shareText, url: verifyUrl });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, "_blank", "noopener,noreferrer");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      toast.success(t("linkCopied"));
    } catch {
      window.prompt(t("verifyLink"), verifyUrl);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      <a href={pdfUrl} className={buttonVariants({ size: "lg", className: "col-span-2" })} download>
        <Download aria-hidden /> {t("downloadPdf")}
      </a>
      <Button variant="secondary" size="lg" onClick={share}>
        <Share2 aria-hidden /> {t("share")}
      </Button>
      <Button variant="secondary" size="lg" onClick={copy}>
        <Link2 aria-hidden /> {t("verifyLink")}
      </Button>
    </div>
  );
}
