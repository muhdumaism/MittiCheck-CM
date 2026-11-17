import Link from "next/link";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronRight, Sprout, Bell } from "lucide-react";
import { requirePageUser } from "@/lib/auth/session";
import { getLanguageNames } from "@/i18n/language-names";
import { formatPhone } from "@/lib/phone";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/states";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { LogoutButton } from "@/components/logout-button";
import { ProfileForm } from "./profile-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");
  return { title: t("title") };
}

export default async function ProfilePage() {
  const user = await requirePageUser(["FARMER"]);
  const [t, locale, names] = await Promise.all([getTranslations(), getLocale(), getLanguageNames()]);
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title={t("profile.title")} description={t("profile.memberSince", { date: formatDate(user.createdAt, locale) })} />

      <nav aria-label={t("profile.title")} className="divide-y divide-border overflow-hidden rounded-[10px] border border-border bg-surface md:hidden">
        <Link href="/app/farms" className="flex min-h-14 items-center gap-3 px-4 font-semibold text-ink hover:bg-sunken">
          <Sprout className="size-5 text-ink-2" aria-hidden /> <span className="flex-1">{t("nav.farms")}</span> <ChevronRight className="size-5 text-ink-3" aria-hidden />
        </Link>
        <Link href="/app/notifications" className="flex min-h-14 items-center gap-3 px-4 font-semibold text-ink hover:bg-sunken">
          <Bell className="size-5 text-ink-2" aria-hidden /> <span className="flex-1">{t("nav.notifications")}</span> <ChevronRight className="size-5 text-ink-3" aria-hidden />
        </Link>
      </nav>

      <section aria-labelledby="details" className="rounded-[10px] border border-border bg-surface p-4 sm:p-6">
        <h2 id="details" className="mb-1 text-base font-semibold text-ink">
          {t("profile.details")}
        </h2>
        <p className="mb-4 text-sm text-ink-2">
          {t("profile.phone")}: <span className="tnum font-semibold text-ink">{formatPhone(user.phone)}</span>
        </p>
        <ProfileForm
          languageNames={names}
          initial={{ name: user.name, village: user.village ?? "", district: user.district ?? "", state: user.state ?? "", language: user.language }}
        />
      </section>

      <section aria-labelledby="appearance" className="rounded-[10px] border border-border bg-surface p-4 sm:p-6">
        <h2 id="appearance" className="mb-3 text-base font-semibold text-ink">
          {t("profile.appearance")}
        </h2>
        <ThemeSwitcher />
      </section>

      <LogoutButton className="self-start" />
    </div>
  );
}
