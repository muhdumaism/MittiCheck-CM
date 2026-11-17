import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { WifiOff } from "lucide-react";
import { Brand } from "@/components/brand";
import { OfflineActions } from "./offline-actions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("offline");
  return { title: t("title") };
}

export default async function OfflinePage() {
  const t = await getTranslations();
  return (
    <div className="min-h-dvh">
      <header className="border-b border-border">
        <div className="mx-auto max-w-3xl px-4 py-2 sm:px-6">
          <Brand label={t("meta.appName")} />
        </div>
      </header>
      <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-10 sm:px-6">
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-sunken text-ink-2">
          <WifiOff className="size-6" aria-hidden />
        </span>
        <div>
          <h1 className="text-xl font-bold text-ink sm:text-2xl">{t("offline.title")}</h1>
          <p className="mt-1 max-w-prose text-ink-2">{t("offline.body")}</p>
        </div>
        <OfflineActions />
      </main>
    </div>
  );
}
