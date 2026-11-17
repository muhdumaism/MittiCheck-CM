import { useTranslations } from "next-intl";
import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import type { Tone } from "@/config/soil-ranges";
import { cn } from "@/lib/utils";

const TONE_CLASS: Record<Tone, string> = {
  low: "bg-low-bg text-low border-low/25",
  medium: "bg-medium-bg text-medium border-medium/25",
  ok: "bg-ok-bg text-ok border-ok/25",
};

const TONE_ICON = { low: CircleAlert, medium: TriangleAlert, ok: CircleCheck } as const;

/** Rating = colour + icon + text label, never colour alone. */
export function RatingPill({ rating, tone, size = "md", className }: { rating: string; tone: Tone; size?: "sm" | "md"; className?: string }) {
  const t = useTranslations("ratings");
  const Icon = TONE_ICON[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border font-semibold",
        size === "sm" ? "h-6 px-2 text-xs" : "h-7 px-2.5 text-xs sm:text-sm",
        TONE_CLASS[tone],
        className,
      )}
    >
      <Icon className={size === "sm" ? "size-3.5" : "size-4"} aria-hidden strokeWidth={2.25} />
      {t(rating)}
    </span>
  );
}

export function TonePill({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  const Icon = TONE_ICON[tone];
  return (
    <span className={cn("inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold", TONE_CLASS[tone], className)}>
      <Icon className="size-4" aria-hidden strokeWidth={2.25} />
      {children}
    </span>
  );
}
