"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { PackagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useErrorText } from "@/components/use-action-error";
import { addCatalogueAction } from "@/app/admin/manage-actions";

/** One click adds the ready-made labs, test types and 4 weeks of slots (safe: never changes existing data). */
export function CatalogueButton({ variant = "secondary" }: { variant?: "primary" | "secondary" }) {
  const t = useTranslations("admin.catalogue");
  const router = useRouter();
  const errText = useErrorText();
  const [pending, start] = useTransition();
  return (
    <Button
      variant={variant}
      loading={pending}
      onClick={() =>
        start(async () => {
          const res = await addCatalogueAction();
          if (!res.ok) {
            toast.error(errText(res.error));
            return;
          }
          const { labs, testTypes, slots } = res.data;
          if (labs + testTypes + slots === 0) toast.info(t("nothingNew"));
          else toast.success(t("added", { labs, testTypes, slots }));
          router.refresh();
        })
      }
    >
      <PackagePlus aria-hidden /> {t("button")}
    </Button>
  );
}
