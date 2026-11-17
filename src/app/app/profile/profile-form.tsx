"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { useErrorText } from "@/components/use-action-error";
import { profileSchema, type ProfileInput } from "@/lib/validation/schemas";
import { updateProfile } from "@/app/app/actions";

export function ProfileForm({ initial, languageNames }: { initial: ProfileInput; languageNames: Record<string, string> }) {
  const t = useTranslations("profile");
  const tf = useTranslations("errors.fields");
  const tc = useTranslations("common");
  const errText = useErrorText();
  const router = useRouter();
  const [pending, start] = useTransition();
  const form = useForm<ProfileInput>({ resolver: zodResolver(profileSchema), defaultValues: initial });
  const e = form.formState.errors;
  const msg = (m?: string) => (m ? (tf.has(m) ? tf(m) : m) : undefined);

  return (
    <form
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={form.handleSubmit((values) =>
        start(async () => {
          const res = await updateProfile(values);
          if (!res.ok) {
            toast.error(errText(res.error));
            return;
          }
          toast.success(t("saved"));
          router.refresh();
        }),
      )}
    >
      <Field label={t("name")} htmlFor="p-name" error={msg(e.name?.message)} className="sm:col-span-2">
        <Input id="p-name" autoComplete="name" aria-invalid={!!e.name} aria-describedby="p-name-desc" {...form.register("name")} />
      </Field>
      <Field label={t("village")} htmlFor="p-village" error={msg(e.village?.message)}>
        <Input id="p-village" aria-invalid={!!e.village} aria-describedby="p-village-desc" {...form.register("village")} />
      </Field>
      <Field label={t("district")} htmlFor="p-district" error={msg(e.district?.message)}>
        <Input id="p-district" aria-invalid={!!e.district} aria-describedby="p-district-desc" {...form.register("district")} />
      </Field>
      <Field label={t("state")} htmlFor="p-state" optional={tc("optional")}>
        <Input id="p-state" autoComplete="address-level1" {...form.register("state")} />
      </Field>
      <Field label={t("language")} htmlFor="p-language" hint={t("languageHint")}>
        <Select id="p-language" aria-describedby="p-language-desc" {...form.register("language")}>
          {Object.entries(languageNames).map(([code, name]) => (
            <option key={code} value={code} lang={code}>
              {name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" loading={pending}>
          {tc("save")}
        </Button>
      </div>
    </form>
  );
}
