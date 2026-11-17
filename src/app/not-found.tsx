import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SearchX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <main id="main" className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-16">
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-sunken text-ink-2">
        <SearchX className="size-6" aria-hidden />
      </span>
      <h1 className="text-xl font-bold text-ink sm:text-2xl">{t("notFoundTitle")}</h1>
      <p className="text-ink-2">{t("notFoundBody")}</p>
      <Link href="/" className={buttonVariants({})}>
        {t("goHome")}
      </Link>
    </main>
  );
}
