"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useErrorText } from "@/components/use-action-error";
import { markAllNotificationsRead } from "@/app/app/actions";

export function MarkAllRead() {
  const t = useTranslations("notificationsUi");
  const errText = useErrorText();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="secondary"
      loading={pending}
      onClick={() =>
        start(async () => {
          const res = await markAllNotificationsRead();
          if (!res.ok) toast.error(errText(res.error));
          router.refresh();
        })
      }
    >
      <CheckCheck aria-hidden /> {t("markAll")}
    </Button>
  );
}
