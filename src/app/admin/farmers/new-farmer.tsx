"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useErrorText } from "@/components/use-action-error";
import { createFarmerAction } from "./actions";

export function NewFarmerButton({ languageNames }: { languageNames: Record<string, string> }) {
  const t = useTranslations();
  const tf = useTranslations("errors.fields");
  const locale = useLocale();
  const router = useRouter();
  const errText = useErrorText();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", village: "", district: "", language: locale });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const err = (k: string) => (errors[k] ? (tf.has(errors[k]) ? tf(errors[k]) : errors[k]) : undefined);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <UserPlus aria-hidden /> {t("admin.farmers.add")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        {open && (
          <DialogContent title={t("admin.farmers.add")} description={t("admin.farmers.addHint")}>
            <form
              noValidate
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  const res = await createFarmerAction(form);
                  if (!res.ok) {
                    setErrors(res.fieldErrors ?? {});
                    toast.error(errText(res.error));
                    return;
                  }
                  toast.success(t("admin.farmers.added"));
                  setOpen(false);
                  router.push(`/admin/farmers/${res.data.id}`);
                });
              }}
            >
              <Field label={t("profile.name")} htmlFor="nf-name" error={err("name")} className="sm:col-span-2">
                <Input id="nf-name" value={form.name} onChange={set("name")} aria-invalid={!!errors.name} aria-describedby="nf-name-desc" />
              </Field>
              <Field label={t("profile.phone")} htmlFor="nf-phone" error={err("phone")}>
                <Input id="nf-phone" type="tel" inputMode="numeric" value={form.phone} onChange={set("phone")} className="tnum" aria-invalid={!!errors.phone} aria-describedby="nf-phone-desc" />
              </Field>
              <Field label={t("profile.language")} htmlFor="nf-lang">
                <Select id="nf-lang" value={form.language} onChange={set("language")}>
                  {Object.entries(languageNames).map(([c, n]) => (
                    <option key={c} value={c}>
                      {n}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("profile.village")} htmlFor="nf-village" error={err("village")}>
                <Input id="nf-village" value={form.village} onChange={set("village")} aria-invalid={!!errors.village} aria-describedby="nf-village-desc" />
              </Field>
              <Field label={t("profile.district")} htmlFor="nf-district" error={err("district")}>
                <Input id="nf-district" value={form.district} onChange={set("district")} aria-invalid={!!errors.district} aria-describedby="nf-district-desc" />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" loading={pending}>
                  {t("common.save")}
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
