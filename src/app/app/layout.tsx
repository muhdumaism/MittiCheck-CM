import { getTranslations } from "next-intl/server";
import { requirePageUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { Brand } from "@/components/brand";
import { FarmerTopNav, FarmerTabBar, BellLink } from "@/components/farmer/nav";

export default async function FarmerLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser(["FARMER"]);
  const t = await getTranslations();
  const unread = await prisma.notification.count({ where: { userId: user.id, readAt: null } });

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 rounded-[8px] bg-primary px-4 py-3 font-semibold text-primary-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t("common.skipToContent")}
      </a>
      <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-sm no-print">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Brand href="/app" label={t("meta.appName")} />
          <FarmerTopNav />
          <div className="flex items-center gap-1">
            <BellLink count={unread} />
          </div>
        </div>
      </header>
      <main id="main" className="route-fade mx-auto w-full max-w-5xl flex-1 px-4 pb-32 pt-5 sm:px-6 md:pb-16 md:pt-8">
        {children}
      </main>
      <FarmerTabBar />
    </div>
  );
}
