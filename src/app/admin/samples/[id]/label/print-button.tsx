"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton({ auto }: { auto?: boolean }) {
  const t = useTranslations("admin.checkin");
  useEffect(() => {
    if (auto) {
      const id = setTimeout(() => window.print(), 400);
      return () => clearTimeout(id);
    }
  }, [auto]);
  return (
    <Button onClick={() => window.print()}>
      <Printer aria-hidden /> {t("printLabel")}
    </Button>
  );
}
