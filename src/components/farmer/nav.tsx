"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Bell, CalendarPlus, ClipboardList, FileText, Home, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/app", key: "home", icon: Home, exact: true },
  { href: "/app/book", key: "book", icon: CalendarPlus },
  { href: "/app/bookings", key: "myTests", icon: ClipboardList },
  { href: "/app/reports", key: "reports", icon: FileText },
  { href: "/app/profile", key: "profile", icon: UserRound },
] as const;

const DESKTOP = [
  { href: "/app", key: "home", exact: true },
  { href: "/app/book", key: "book" },
  { href: "/app/bookings", key: "myTests" },
  { href: "/app/reports", key: "reports" },
  { href: "/app/farms", key: "farms" },
  { href: "/guide", key: "guide" },
  { href: "/app/profile", key: "profile" },
] as const;

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function FarmerTopNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  return (
    <nav aria-label={t("primary")} className="hidden md:block">
      <ul className="flex items-center gap-1">
        {DESKTOP.map((item) => {
          const active = isActive(pathname, item.href, "exact" in item ? item.exact : false);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-12 items-center rounded-[8px] px-3 text-sm font-semibold transition-colors duration-150",
                  active ? "bg-primary-tint text-primary-ink" : "text-ink-2 hover:bg-sunken hover:text-ink",
                )}
              >
                {t(item.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function FarmerTabBar() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  return (
    <nav aria-label={t("primary")} className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-safe md:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map((tab) => {
          const active = isActive(pathname, tab.href, "exact" in tab ? tab.exact : false) || (tab.key === "profile" && pathname.startsWith("/app/farms"));
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] font-semibold leading-tight transition-colors", active ? "text-primary-ink" : "text-ink-2")}
              >
                <span className={cn("inline-flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150", active && "bg-primary-tint")}>
                  <Icon className="size-[22px]" aria-hidden strokeWidth={active ? 2.25 : 1.9} />
                </span>
                <span className="max-w-full truncate px-0.5">{t(tab.key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function BellLink({ count }: { count: number }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  return (
    <Link
      href="/app/notifications"
      aria-label={`${t("notifications")}: ${t("unread", { count })}`}
      aria-current={pathname === "/app/notifications" ? "page" : undefined}
      className="relative inline-flex size-12 items-center justify-center rounded-[8px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
    >
      <Bell className="size-[22px]" aria-hidden />
      {count > 0 && (
        <span className="tnum absolute right-1.5 top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold leading-5 text-white">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
