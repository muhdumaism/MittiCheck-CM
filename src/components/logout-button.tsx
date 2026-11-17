"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/app/login/actions";

export function LogoutButton({ className, variant = "secondary", compact }: { className?: string; variant?: "secondary" | "ghost"; compact?: boolean }) {
  const t = useTranslations("common");
  const [pending, start] = useTransition();
  return (
    <Button
      variant={variant}
      className={className}
      loading={pending}
      size={compact ? "icon" : "md"}
      aria-label={compact ? t("logout") : undefined}
      onClick={() =>
        start(async () => {
          await logoutAction();
          // Remove reports/pages the service worker kept for offline use on this device.
          try {
            navigator.serviceWorker?.controller?.postMessage("mc-clear");
            if ("caches" in window) await Promise.all(["mc-reports", "mc-pages-v1"].map((k) => caches.delete(k)));
          } catch {
            /* ignore */
          }
          // Full reload clears any client cache of the signed-in pages.
          window.location.assign("/");
        })
      }
    >
      <LogOut aria-hidden /> {!compact && t("logout")}
    </Button>
  );
}
