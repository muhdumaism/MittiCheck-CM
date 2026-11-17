import Link from "next/link";
import { cn } from "@/lib/utils";

/** Mark: three soil horizons under a sprout. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden focusable="false">
      <rect width="32" height="32" rx="8" fill="var(--primary)" />
      <path d="M16 14.5c0-3.6 2.4-6 6-6 0 3.6-2.4 6-6 6Z" fill="#E6EFE7" />
      <path d="M16 14.5c0-2.9-1.9-4.8-4.8-4.8 0 2.9 1.9 4.8 4.8 4.8Z" fill="#E6EFE7" opacity=".8" />
      <path d="M16 14.5V18" stroke="#E6EFE7" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M6 19h20" stroke="#E6EFE7" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 22.5h16" stroke="#D9A189" strokeWidth="2" strokeLinecap="round" />
      <path d="M10 26h12" stroke="#B5562F" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ href = "/", label, className }: { href?: string; label: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex min-h-12 items-center gap-2.5 rounded-[8px] font-bold text-ink", className)}>
      <LogoMark />
      <span className="text-lg tracking-tight">{label}</span>
    </Link>
  );
}
