"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import { LogoMark } from "@/components/brand";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { LogoutButton } from "@/components/logout-button";
import { CommandPalette } from "./command-palette";
import { NAV_ADMIN, NAV_MAIN, isActive, type NavItem } from "./nav-items";
import { setLabScopeAction } from "@/app/admin/shell-actions";
import { cn } from "@/lib/utils";

interface Props {
  user: { name: string; role: "STAFF" | "ADMIN" | "FARMER" };
  labs: { id: string; name: string }[];
  labScope: string | null;
  labName: string | null;
  appName: string;
  children: React.ReactNode;
}

export function AdminShell({ user, labs, labScope, labName, appName, children }: Props) {
  const t = useTranslations("admin");
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pending, start] = useTransition();
  const isAdmin = user.role === "ADMIN";

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("mc-sidebar") === "1");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem("mc-sidebar", c ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !c;
    });
  };

  const adminItems = NAV_ADMIN.filter((i) => !i.adminOnly || isAdmin);
  const crumbs = buildCrumbs(pathname);

  const nav = (compact: boolean) => (
    <nav aria-label={t("nav.label")} className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      <NavGroup items={NAV_MAIN} compact={compact} pathname={pathname} />
      <div>
        {!compact && <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wide text-ink-2">{t("nav.manage")}</p>}
        <NavGroup items={adminItems} compact={compact} pathname={pathname} />
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-[8px] bg-primary px-4 py-3 font-semibold text-primary-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t("skip")}
      </a>

      {/* Desktop sidebar */}
      <aside className={cn("no-print sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 ease-out lg:flex", collapsed ? "w-[72px]" : "w-60")}>
        <div className={cn("flex h-16 items-center border-b border-border", collapsed ? "justify-center px-2" : "justify-between px-4")}>
          <Link href="/admin" className="flex min-h-12 items-center gap-2.5 font-bold text-ink" aria-label={appName}>
            <LogoMark />
            {!collapsed && <span className="text-base">{appName}</span>}
          </Link>
        </div>
        {nav(collapsed)}
        <div className={cn("border-t border-border p-3", collapsed && "flex justify-center")}>
          <button
            type="button"
            onClick={toggle}
            className="inline-flex h-10 items-center gap-2 rounded-[8px] px-2.5 text-sm font-semibold text-ink-2 hover:bg-sunken hover:text-ink"
            aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
            aria-expanded={!collapsed}
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" aria-hidden /> : <PanelLeftClose className="size-[18px]" aria-hidden />}
            {!collapsed && t("nav.collapse")}
          </button>
        </div>
      </aside>

      {/* Mobile / tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t("nav.label")}>
          <button type="button" className="anim-overlay absolute inset-0 bg-[#1f1b16]/45" aria-label={t("nav.close")} onClick={() => setMobileOpen(false)} />
          <div className="anim-sheet absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <span className="flex items-center gap-2.5 font-bold text-ink">
                <LogoMark /> {appName}
              </span>
              <button type="button" onClick={() => setMobileOpen(false)} className="inline-flex size-12 items-center justify-center rounded-[8px] text-ink-2 hover:bg-sunken" aria-label={t("nav.close")}>
                <X className="size-5" aria-hidden />
              </button>
            </div>
            {nav(false)}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-sm">
          <div className="flex h-16 items-center gap-2 px-3 sm:px-5">
            <button type="button" onClick={() => setMobileOpen(true)} className="inline-flex size-12 items-center justify-center rounded-[8px] text-ink-2 hover:bg-sunken lg:hidden" aria-label={t("nav.open")}>
              <Menu className="size-5" aria-hidden />
            </button>
            <nav aria-label={t("breadcrumbs")} className="hidden min-w-0 flex-1 md:block">
              <ol className="flex items-center gap-1 text-sm">
                {crumbs.map((c, i) => (
                  <li key={c.href} className="flex min-w-0 items-center gap-1">
                    {i > 0 && <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden />}
                    {i === crumbs.length - 1 ? (
                      <span aria-current="page" className="truncate font-semibold text-ink">
                        {t(c.label)}
                      </span>
                    ) : (
                      <Link href={c.href} className="truncate text-ink-2 hover:text-ink">
                        {t(c.label)}
                      </Link>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
            <div className="flex-1 md:hidden" />
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex h-10 min-w-10 items-center gap-2 rounded-[8px] border border-border bg-surface px-2.5 text-sm text-ink-2 transition-colors hover:border-border-strong hover:text-ink sm:w-64"
              title={t("search.open")}
            >
              <Search className="size-4 shrink-0" aria-hidden />
              <span className="sr-only flex-1 truncate text-left sm:not-sr-only sm:min-w-0 sm:overflow-hidden sm:whitespace-nowrap">{t("search.placeholder")}</span>
              <kbd aria-hidden className="hidden rounded border border-border bg-sunken px-1.5 text-xs font-semibold sm:inline">Ctrl K</kbd>
            </button>
            {isAdmin ? (
              <label className="hidden items-center md:flex">
                <span className="sr-only">{t("labSwitcher")}</span>
                <select
                  value={labScope ?? "all"}
                  disabled={pending}
                  onChange={(e) => {
                    const v = e.target.value;
                    start(async () => {
                      await setLabScopeAction(v);
                      router.refresh();
                    });
                  }}
                  className="h-10 max-w-48 truncate rounded-[8px] border border-border bg-surface px-2.5 text-sm font-semibold text-ink"
                >
                  <option value="all">{t("allLabs")}</option>
                  {labs.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              labName && <span className="hidden max-w-56 truncate text-sm font-semibold text-ink-2 md:inline">{labName}</span>
            )}
            <div className="hidden xl:block">
              <ThemeSwitcher compact />
            </div>
            <div className="flex items-center gap-1 border-l border-border pl-2">
              <span className="hidden text-right text-xs leading-tight sm:block">
                <span className="block max-w-36 truncate font-semibold text-ink">{user.name}</span>
                <span className="text-ink-2">{t(`roles.${user.role}`)}</span>
              </span>
              <LogoutButton variant="ghost" compact />
            </div>
          </div>
        </header>
        {isAdmin && (
          <div className="no-print border-b border-border bg-surface px-3 py-2 md:hidden">
            <label className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-ink-2">{t("labSwitcher")}</span>
              <select
                value={labScope ?? "all"}
                onChange={(e) => {
                  const v = e.target.value;
                  start(async () => {
                    await setLabScopeAction(v);
                    router.refresh();
                  });
                }}
                className="h-10 min-w-0 flex-1 rounded-[8px] border border-border bg-surface px-2 text-sm font-semibold text-ink"
              >
                <option value="all">{t("allLabs")}</option>
                {labs.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        <main id="main" className="route-fade min-w-0 flex-1 px-3 py-5 text-sm sm:px-5 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} isAdmin={isAdmin} />
    </div>
  );
}

function NavGroup({ items, compact, pathname }: { items: NavItem[]; compact: boolean; pathname: string }) {
  const t = useTranslations("admin.nav");
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item) => {
        const active = isActive(pathname, item);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              title={compact ? t(item.key) : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-[8px] text-sm font-semibold transition-colors duration-150",
                compact ? "justify-center px-0" : "px-3",
                active ? "bg-primary-tint text-primary-ink" : "text-ink-2 hover:bg-sunken hover:text-ink",
              )}
            >
              <item.icon className="size-[18px] shrink-0" aria-hidden />
              <span className={cn(compact && "sr-only")}>{t(item.key)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const SEGMENT_LABELS: Record<string, string> = {
  bookings: "nav.bookings",
  checkin: "nav.checkin",
  results: "nav.results",
  slots: "nav.slots",
  farmers: "nav.farmers",
  reports: "nav.reports",
  labs: "nav.labs",
  staff: "nav.staff",
  "test-types": "nav.testTypes",
  ratings: "nav.ratings",
  audit: "nav.audit",
  settings: "nav.settings",
  book: "crumbs.book",
  label: "crumbs.label",
};

function buildCrumbs(pathname: string) {
  const parts = pathname.split("/").filter(Boolean).slice(1);
  const crumbs = [{ href: "/admin", label: "nav.dashboard" }];
  let href = "/admin";
  for (const p of parts) {
    href += `/${p}`;
    crumbs.push({ href, label: SEGMENT_LABELS[p] ?? "crumbs.details" });
  }
  return crumbs;
}
