"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useErrorText } from "@/components/use-action-error";
import { addDirectoryLabAction } from "../actions";

export function AddLabButton({ directoryId, existingCode }: { directoryId: string; existingCode: string | null }) {
  const t = useTranslations("datasets.labs");
  const errText = useErrorText();
  const [code, setCode] = useState(existingCode);
  const [pending, start] = useTransition();

  if (code) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-primary-ink">{t("alreadyAdded", { code })}</span>
        <Link href="/admin/labs" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          {t("openAdmin")}
        </Link>
      </div>
    );
  }
  return (
    <Button
      variant="secondary"
      loading={pending}
      onClick={() =>
        start(async () => {
          const res = await addDirectoryLabAction(directoryId);
          if (!res.ok) {
            toast.error(errText(res.error));
            return;
          }
          setCode(res.data.code);
          toast.success(t("added", { code: res.data.code }));
        })
      }
    >
      <Plus aria-hidden /> {t("addToApp")}
    </Button>
  );
}
