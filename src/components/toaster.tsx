"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="top-center"
      closeButton
      toastOptions={{
        classNames: {
          toast: "!rounded-[10px] !border !border-border !bg-surface !text-ink !shadow-[var(--shadow-pop)] !font-sans !text-sm",
          description: "!text-ink-2",
          success: "[&_[data-icon]]:!text-ok",
          error: "[&_[data-icon]]:!text-low",
          actionButton: "!bg-primary !text-primary-fg !rounded-[8px] !h-9 !px-3 !font-semibold",
          closeButton: "!bg-surface !border-border !text-ink-2",
        },
      }}
    />
  );
}
