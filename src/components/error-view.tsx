"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { RotateCw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ErrorBox } from "@/components/ui/states";

/** Shared body for route error boundaries: human message in the user's language, retry, and a way home. */
export function ErrorView({ error, reset, home = "/" }: { error: Error & { digest?: string }; reset: () => void; home?: string }) {
  const t = useTranslations("errors");
  const tc = useTranslations("common");
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-xl py-6">
      <ErrorBox title={t("title")} body={t("body")}>
        <div className="flex flex-wrap gap-2">
          <Button onClick={reset}>
            <RotateCw aria-hidden /> {tc("retry")}
          </Button>
          <Link href={home} className={buttonVariants({ variant: "secondary" })}>
            {t("goHome")}
          </Link>
        </div>
        {error.digest && <p className="tnum text-xs text-ink-2">Ref: {error.digest}</p>}
      </ErrorBox>
    </div>
  );
}
