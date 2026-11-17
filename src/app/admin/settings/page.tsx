import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePageUser, getLabScope } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getReportFooter, getSmsTemplateOverrides } from "@/lib/settings";
import { getLanguageNames } from "@/i18n/language-names";
import { getTranslator } from "@/i18n/translator";
import { LOCALES } from "@/i18n/locales";
import { SMS_TEMPLATE_KEYS } from "@/config/sms";
import { PageHeader } from "@/components/ui/states";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { LanguageSwitcher } from "@/components/language-switcher";
import { FooterForm, LabDetailsForm, SmsTemplatesForm } from "./settings-forms";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.nav");
  return { title: t("settings") };
}

export default async function SettingsPage() {
  const user = await requirePageUser(["STAFF", "ADMIN"]);
  const t = await getTranslations("admin.settings");
  const scope = await getLabScope(user);
  const names = await getLanguageNames();
  const lab = scope ? await prisma.lab.findUnique({ where: { id: scope } }) : null;
  const isAdmin = user.role === "ADMIN";

  const defaults: Record<string, { footer: string; sms: Record<string, string> }> = {};
  for (const l of LOCALES) {
    const { t: tl } = await getTranslator(l);
    defaults[l] = { footer: tl("pdf.footerDefault"), sms: Object.fromEntries(SMS_TEMPLATE_KEYS.map((k) => [k, tl(`sms.${k}`, { code: "{code}", lab: "{lab}", date: "{date}", time: "{time}", link: "{link}", sampleCode: "{sampleCode}" })])) };
  }
  const [footer, sms] = isAdmin ? await Promise.all([getReportFooter(), getSmsTemplateOverrides()]) : [{}, {}];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title={t("title")} description={t("description")} />

      <section aria-labelledby="lab-details" className="rounded-[10px] border border-border bg-surface p-4 sm:p-5">
        <h2 id="lab-details" className="text-base font-semibold text-ink">
          {t("labDetails")}
        </h2>
        <p className="mb-4 text-sm text-ink-2">{t("labDetailsHint")}</p>
        {lab ? (
          <LabDetailsForm labId={lab.id} initial={{ name: lab.name, address: lab.address, phone: lab.phone, openTime: lab.openTime, closeTime: lab.closeTime }} />
        ) : (
          <p className="text-sm text-ink-2">{t("pickLab")}</p>
        )}
      </section>

      {isAdmin && (
        <>
          <section aria-labelledby="footer-h" className="rounded-[10px] border border-border bg-surface p-4 sm:p-5">
            <h2 id="footer-h" className="text-base font-semibold text-ink">
              {t("footer")}
            </h2>
            <p className="mb-4 text-sm text-ink-2">{t("footerHint")}</p>
            <FooterForm names={names} initial={footer} defaults={Object.fromEntries(LOCALES.map((l) => [l, defaults[l].footer]))} />
          </section>
          <section aria-labelledby="sms-h" className="rounded-[10px] border border-border bg-surface p-4 sm:p-5">
            <h2 id="sms-h" className="text-base font-semibold text-ink">
              {t("sms")}
            </h2>
            <p className="mb-4 text-sm text-ink-2">{t("smsHint")}</p>
            <SmsTemplatesForm names={names} initial={sms} defaults={Object.fromEntries(LOCALES.map((l) => [l, defaults[l].sms]))} keys={[...SMS_TEMPLATE_KEYS]} />
          </section>
        </>
      )}

      <section aria-labelledby="pref-h" className="flex flex-col gap-4 rounded-[10px] border border-border bg-surface p-4 sm:p-5">
        <h2 id="pref-h" className="text-base font-semibold text-ink">
          {t("preferences")}
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <LanguageSwitcher names={names} />
          <ThemeSwitcher />
        </div>
      </section>
    </div>
  );
}
