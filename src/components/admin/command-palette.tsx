"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Command } from "cmdk";
import * as D from "@radix-ui/react-dialog";
import { ClipboardList, Search, UserRound } from "lucide-react";
import { NAV_ADMIN, NAV_MAIN } from "./nav-items";
import { formatPhone } from "@/lib/phone";

interface Results {
  bookings: { id: string; code: string; farmer: string; status: string }[];
  farmers: { id: string; name: string; phone: string; village: string | null }[];
}

/** Ctrl/Cmd+K: jump to a booking by code, a farmer by phone or name, or any page. */
export function CommandPalette({ open, onOpenChange, isAdmin }: { open: boolean; onOpenChange: (o: boolean) => void; isAdmin: boolean }) {
  const t = useTranslations("admin");
  const ts = useTranslations("status");
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Results>({ bookings: [], farmers: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) setQ("");
  }, [open]);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      setResults({ bookings: [], farmers: [] });
      return;
    }
    const ac = new AbortController();
    setLoading(true);
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/search?q=${encodeURIComponent(query)}`, { signal: ac.signal });
        if (res.ok) setResults(await res.json());
      } catch {
        /* aborted or offline */
      } finally {
        setLoading(false);
      }
    }, 150);
    return () => {
      clearTimeout(id);
      ac.abort();
    };
  }, [q]);

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  const pages = [...NAV_MAIN, ...NAV_ADMIN.filter((i) => !i.adminOnly || isAdmin)];
  const itemClass = "flex min-h-11 cursor-pointer items-center gap-3 rounded-[8px] px-3 text-sm text-ink data-[selected=true]:bg-primary-tint data-[selected=true]:text-primary-ink";

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="anim-overlay fixed inset-0 z-50 bg-[#1f1b16]/45" />
        <D.Content className="anim-sheet fixed left-1/2 top-[10vh] z-50 w-[min(640px,calc(100vw-24px))] -translate-x-1/2 overflow-hidden rounded-[10px] border border-border bg-surface shadow-[var(--shadow-pop)]">
          <D.Title className="sr-only">{t("search.title")}</D.Title>
          <D.Description className="sr-only">{t("search.placeholder")}</D.Description>
          <Command shouldFilter={false} label={t("search.title")} className="flex flex-col">
            <div className="flex items-center gap-2 border-b border-border px-4">
              <Search className="size-4 shrink-0 text-ink-2" aria-hidden />
              <Command.Input value={q} onValueChange={setQ} placeholder={t("search.placeholder")} className="h-14 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3" />
              {loading && <span className="size-4 animate-spin rounded-full border-2 border-ink-3 border-r-transparent motion-reduce:animate-none" aria-hidden />}
            </div>
            <Command.List className="max-h-[60vh] overflow-y-auto p-2">
              <Command.Empty className="px-3 py-6 text-sm text-ink-2">{t("search.empty")}</Command.Empty>
              {results.bookings.length > 0 && (
                <Command.Group heading={t("search.bookings")} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-ink-2">
                  {results.bookings.map((b) => (
                    <Command.Item key={b.id} value={`b-${b.id}`} onSelect={() => go(`/admin/bookings?open=${b.id}`)} className={itemClass}>
                      <ClipboardList className="size-4 shrink-0" aria-hidden />
                      <span className="tnum font-semibold">{b.code}</span>
                      <span className="truncate text-ink-2">{b.farmer}</span>
                      <span className="ml-auto shrink-0 text-xs text-ink-2">{ts(b.status)}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {results.farmers.length > 0 && (
                <Command.Group heading={t("search.farmers")} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-ink-2">
                  {results.farmers.map((f) => (
                    <Command.Item key={f.id} value={`f-${f.id}`} onSelect={() => go(`/admin/farmers/${f.id}`)} className={itemClass}>
                      <UserRound className="size-4 shrink-0" aria-hidden />
                      <span className="font-semibold">{f.name || "—"}</span>
                      <span className="tnum truncate text-ink-2">{formatPhone(f.phone)}</span>
                      {f.village && <span className="ml-auto shrink-0 text-xs text-ink-2">{f.village}</span>}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              <Command.Group heading={t("search.pages")} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:text-ink-2">
                {pages
                  .filter((p) => !q.trim() || t(`nav.${p.key}`).toLowerCase().includes(q.trim().toLowerCase()))
                  .map((p) => (
                    <Command.Item key={p.href} value={`p-${p.href}`} onSelect={() => go(p.href)} className={itemClass}>
                      <p.icon className="size-4 shrink-0" aria-hidden />
                      {t(`nav.${p.key}`)}
                    </Command.Item>
                  ))}
              </Command.Group>
            </Command.List>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
