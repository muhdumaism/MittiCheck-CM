import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * MittiCheck mark: a check that grows into a leaf, over furrowed soil, on a deep field-green tile.
 * The same drawing lives in public/icons/icon.svg (favicon and app icons).
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)} aria-hidden focusable="false">
      <defs>
        <linearGradient id="mc-mark-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a8c50" />
          <stop offset="1" stopColor="#14482a" />
        </linearGradient>
        <linearGradient id="mc-mark-leaf" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#9fdc7c" />
          <stop offset="1" stopColor="#e3f7c8" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#mc-mark-bg)" />
      {/* furrowed soil */}
      <path d="M5.5 23.2C10.6 21 21.4 21 26.5 23.2" fill="none" stroke="#f0b35e" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M9 26.8c4.3-1.5 9.7-1.5 14 0" fill="none" stroke="#c97a3c" strokeWidth="2" strokeLinecap="round" />
      {/* the check, whose long arm grows into a leaf */}
      <path d="M9.4 14.6 13.6 18.4 20.6 9.9" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20.6 9.9C20 6.4 22.7 4.3 26.2 4.5 26.3 7.9 24 10.4 20.6 9.9Z" fill="url(#mc-mark-leaf)" />
      <path d="M20.6 9.9 24.2 6.6" stroke="#2f7a45" strokeWidth="0.9" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}

/** Logo: mark + wordmark. "MittiCheck" is set as Mitti (ink) + Check (brand green); other scripts show as given. */
export function Brand({ href = "/", label, className }: { href?: string; label: string; className?: string }) {
  const split = label === "MittiCheck";
  return (
    <Link href={href} className={cn("brand inline-flex min-h-12 items-center gap-2.5 rounded-[8px] text-ink", className)} aria-label={label}>
      <LogoMark />
      <span className="text-[1.2rem] font-extrabold leading-none tracking-[-0.02em]" aria-hidden>
        {split ? (
          <>
            Mitti<span className="brand-accent">Check</span>
          </>
        ) : (
          label
        )}
      </span>
    </Link>
  );
}
