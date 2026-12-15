import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

/** Shared layout pieces for guide detail pages. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-ink-2 hover:text-ink">
      <ArrowLeft className="size-4" aria-hidden /> {label}
    </Link>
  );
}

export function Section({ title, children, tone }: { title: string; children: React.ReactNode; tone?: "low" | "medium" | "ok" }) {
  const border = tone === "low" ? "border-l-low" : tone === "medium" ? "border-l-medium" : tone === "ok" ? "border-l-ok" : "border-l-border-strong";
  return (
    <section className={`rounded-[12px] border border-border border-l-4 ${border} bg-surface p-4 sm:p-5`}>
      <h2 className="mb-1.5 text-sm font-semibold uppercase tracking-wide text-ink-2">{title}</h2>
      <div className="max-w-prose text-[0.95rem] leading-relaxed text-ink">{children}</div>
    </section>
  );
}

export function SourceLink({ href, label }: { href: string | null; label: string }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">
      <ExternalLink className="size-4" aria-hidden /> {label}
    </a>
  );
}
