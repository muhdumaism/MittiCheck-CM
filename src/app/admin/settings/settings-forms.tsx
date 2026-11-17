"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { useErrorText } from "@/components/use-action-error";
import { saveFooterAction, saveLabDetailsAction, saveSmsTemplatesAction } from "../manage-actions";

export function LabDetailsForm({ labId, initial }: { labId: string; initial: { name: string; address: string; phone: string; openTime: string; closeTime: string } }) {
  const t = useTranslations("admin.labs");
  const tc = useTranslations("common");
  const tf = useTranslations("errors.fields");
  const router = useRouter();
  const errText = useErrorText();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const err = (k: string) => (errors[k] ? (tf.has(errors[k]) ? tf(errors[k]) : errors[k]) : undefined);
  const input = (k: keyof typeof form, label: string, type = "text", className?: string) => (
    <Field label={label} htmlFor={`ld-${k}`} error={err(k)} className={className}>
      <Input id={`ld-${k}`} type={type} value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} aria-invalid={!!errors[k]} aria-describedby={`ld-${k}-desc`} />
    </Field>
  );
  return (
    <form
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveLabDetailsAction(labId, form);
          if (!res.ok) {
            setErrors(res.fieldErrors ?? {});
            toast.error(errText(res.error));
            return;
          }
          toast.success(t("saved"));
          router.refresh();
        });
      }}
    >
      {input("name", t("name"), "text", "sm:col-span-2")}
      {input("address", t("address"), "text", "sm:col-span-2")}
      {input("phone", t("phone"), "tel")}
      <div className="grid grid-cols-2 gap-3">
        {input("openTime", t("opens"), "time")}
        {input("closeTime", t("closes"), "time")}
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" loading={pending}>
          {tc("save")}
        </Button>
      </div>
    </form>
  );
}

export function FooterForm({ names, initial, defaults }: { names: Record<string, string>; initial: Record<string, string>; defaults: Record<string, string> }) {
  const t = useTranslations("admin.settings");
  const tc = useTranslations("common");
  const errText = useErrorText();
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveFooterAction(values);
          if (!res.ok) toast.error(errText(res.error));
          else {
            toast.success(t("saved"));
            router.refresh();
          }
        });
      }}
    >
      {Object.entries(names).map(([l, name]) => (
        <Field key={l} label={name} htmlFor={`footer-${l}`} hint={t("leaveEmpty")}>
          <Textarea id={`footer-${l}`} lang={l} value={values[l] ?? ""} placeholder={defaults[l]} onChange={(e) => setValues((v) => ({ ...v, [l]: e.target.value }))} maxLength={600} className="min-h-20 text-sm" aria-describedby={`footer-${l}-desc`} />
        </Field>
      ))}
      <Button type="submit" loading={pending} className="self-start">
        {tc("save")}
      </Button>
    </form>
  );
}

export function SmsTemplatesForm({ names, initial, defaults, keys }: { names: Record<string, string>; initial: Record<string, Record<string, string>>; defaults: Record<string, Record<string, string>>; keys: string[] }) {
  const t = useTranslations("admin.settings");
  const tc = useTranslations("common");
  const errText = useErrorText();
  const router = useRouter();
  const [values, setValues] = useState<Record<string, Record<string, string>>>(initial);
  const [lang, setLang] = useState(Object.keys(names)[0]);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveSmsTemplatesAction(values);
          if (!res.ok) toast.error(errText(res.error));
          else {
            toast.success(t("saved"));
            router.refresh();
          }
        });
      }}
    >
      <div role="tablist" aria-label={tc("language")} className="flex gap-1.5">
        {Object.entries(names).map(([l, name]) => (
          <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => setLang(l)} className={`inline-flex h-11 items-center rounded-full border px-3.5 text-sm font-semibold ${lang === l ? "border-primary bg-primary-tint text-primary-ink" : "border-border bg-surface text-ink-2"}`}>
            {name}
          </button>
        ))}
      </div>
      {keys.map((k) => (
        <Field key={`${lang}-${k}`} label={t(`smsKeys.${k}`)} htmlFor={`sms-${lang}-${k}`} hint={t("placeholders")}>
          <Textarea
            id={`sms-${lang}-${k}`}
            lang={lang}
            value={values[lang]?.[k] ?? ""}
            placeholder={defaults[lang]?.[k]}
            onChange={(e) => setValues((v) => ({ ...v, [lang]: { ...(v[lang] ?? {}), [k]: e.target.value } }))}
            maxLength={320}
            className="min-h-20 text-sm"
            aria-describedby={`sms-${lang}-${k}-desc`}
          />
        </Field>
      ))}
      <Button type="submit" loading={pending} className="self-start">
        {tc("save")}
      </Button>
    </form>
  );
}
