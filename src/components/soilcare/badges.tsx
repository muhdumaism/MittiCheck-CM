import { getTranslations } from "next-intl/server";
import { Database, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

/** Every page built from the SOIL CARE collection says whether it shows real or synthetic data. */
export async function DatasetBadge({ kind, className }: { kind: "real" | "synthetic"; className?: string }) {
  const t = await getTranslations("datasets");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide",
        kind === "real" ? "border-ok/30 bg-ok-bg text-ok" : "border-medium/30 bg-medium-bg text-medium",
        className,
      )}
    >
      {kind === "real" ? <Database className="size-3.5" aria-hidden /> : <FlaskConical className="size-3.5" aria-hidden />}
      {kind === "real" ? t("realBadge") : t("syntheticBadge")}
    </span>
  );
}

export function SourceNote({ text, className }: { text: string; className?: string }) {
  return <p className={cn("text-xs text-ink-3", className)}>SOIL CARE Complete Dataset Collection · {text}</p>;
}

/** "Not Available" in the source stays visibly not available. */
export async function Value({ value, className }: { value: string | null | undefined; className?: string }) {
  const t = await getTranslations("datasets");
  if (!value) return <span className={cn("text-ink-3", className)}>{t("notAvailable")}</span>;
  return <span className={className}>{value}</span>;
}
