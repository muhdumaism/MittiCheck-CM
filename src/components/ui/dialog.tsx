"use client";

import * as React from "react";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

/**
 * One component, two shapes: a bottom sheet on phones, a centred dialog
 * (variant "dialog") or right-side drawer (variant "drawer") on larger screens.
 */
export function DialogContent({
  title,
  description,
  children,
  variant = "dialog",
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  variant?: "dialog" | "drawer";
  className?: string;
}) {
  const t = useTranslations("common");
  return (
    <D.Portal>
      <D.Overlay className="anim-overlay fixed inset-0 z-50 bg-[#1f1b16]/45" />
      <D.Content
        className={cn(
          "anim-sheet fixed z-50 flex max-h-[92dvh] flex-col border border-border bg-surface shadow-[var(--shadow-pop)] outline-none",
          "inset-x-0 bottom-0 rounded-t-[14px] pb-safe",
          variant === "dialog" && "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-[12vh] sm:w-[min(560px,calc(100vw-32px))] sm:-translate-x-1/2 sm:rounded-[10px]",
          variant === "drawer" && "sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[min(560px,100vw)] sm:rounded-none sm:border-y-0 sm:border-r-0",
          className,
        )}
      >
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border-strong sm:hidden" aria-hidden />
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <D.Title className="text-lg font-semibold text-ink">{title}</D.Title>
            {description ? <D.Description className="mt-0.5 text-sm text-ink-2">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
          </div>
          <D.Close className="-mr-2 -mt-1 inline-flex size-12 shrink-0 items-center justify-center rounded-[8px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink" aria-label={t("close")}>
            <X className="size-5" />
          </D.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </D.Content>
    </D.Portal>
  );
}
