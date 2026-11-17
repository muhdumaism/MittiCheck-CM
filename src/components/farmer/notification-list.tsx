"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check, ChevronRight } from "lucide-react";
import { markNotificationRead } from "@/app/app/actions";
import { useErrorText } from "@/components/use-action-error";
import { cn, formatDate, formatDateTime } from "@/lib/utils";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  link: string | null;
  createdAt: string;
  readAt: string | null;
}

export function NotificationList({ items, compact }: { items: NotificationItem[]; compact?: boolean }) {
  const t = useTranslations("notificationsUi");
  const locale = useLocale();
  const errText = useErrorText();
  const [, start] = useTransition();
  const [optimistic, setRead] = useOptimistic(items, (state, id: string) => state.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)));

  const markRead = (id: string) =>
    start(async () => {
      setRead(id);
      const res = await markNotificationRead(id);
      if (!res.ok) toast.error(errText(res.error));
    });

  if (compact) {
    // One line per update; the whole row opens it. Used on the home screen.
    return (
      <ul className="divide-y divide-border overflow-hidden rounded-[12px] border border-border bg-surface">
        {optimistic.map((n) => {
          const unread = !n.readAt;
          const content = (
            <>
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", unread ? "bg-accent" : "bg-border-strong")} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-ink">
                    {unread && <span className="sr-only">{t("new")}: </span>}
                    {n.title}
                  </span>
                  <span className="tnum shrink-0 text-xs text-ink-3">{formatDate(new Date(n.createdAt), locale, { day: "numeric", month: "short" })}</span>
                </span>
                <span className="mt-0.5 line-clamp-1 text-sm text-ink-2">{n.body}</span>
              </span>
              {n.link && <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden />}
            </>
          );
          const rowClass = "flex min-h-14 items-center gap-3 px-4 py-2.5";
          return (
            <li key={n.id}>
              {n.link ? (
                <Link href={n.link} onClick={() => unread && markRead(n.id)} className={cn(rowClass, "transition-colors hover:bg-sunken")}>
                  {content}
                </Link>
              ) : (
                <div className={rowClass}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-[10px] border border-border bg-surface">
      {optimistic.map((n) => {
        const unread = !n.readAt;
        return (
          <li key={n.id} className={cn("flex items-start gap-3 px-4 py-3 sm:px-5", unread && "bg-primary-tint/40")}>
            <span aria-hidden className={cn("mt-2 size-2 shrink-0 rounded-full", unread ? "bg-accent" : "bg-transparent")} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">
                {unread && <span className="sr-only">{t("new")}: </span>}
                {n.title}
              </p>
              <p className="mt-0.5 text-sm text-ink-2">{n.body}</p>
              <p className="tnum mt-1 text-xs text-ink-2">{formatDateTime(new Date(n.createdAt), locale)}</p>
              {n.link && (
                <Link href={n.link} onClick={() => unread && markRead(n.id)} className="mt-1 inline-flex min-h-10 items-center gap-0.5 text-sm font-semibold text-primary-ink underline-offset-4 hover:underline">
                  {t("open")} <ChevronRight className="size-4" aria-hidden />
                </Link>
              )}
            </div>
            {unread && (
              <button
                type="button"
                onClick={() => markRead(n.id)}
                className="-mr-2 inline-flex size-12 shrink-0 items-center justify-center rounded-[8px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
                aria-label={`${t("markRead")}: ${n.title}`}
              >
                <Check className="size-5" aria-hidden />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
