"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { OtpInput } from "@/components/otp-input";
import { useErrorText } from "@/components/use-action-error";
import { phoneSchema, profileSchema, type ProfileInput } from "@/lib/validation/schemas";
import { cn } from "@/lib/utils";
import { completeProfileAction, requestOtpAction, verifyOtpAction } from "./actions";

type Step = "phone" | "otp" | "profile";
const STEPS: Step[] = ["phone", "otp", "profile"];

export function LoginFlow({
  initialStep,
  next,
  languageNames,
  defaults,
  demoAccounts,
}: {
  initialStep: Step;
  next?: string;
  languageNames: Record<string, string>;
  defaults: { language?: string; phone?: string };
  demoAccounts?: { phone: string; label: string }[];
}) {
  const t = useTranslations("login");
  const tf = useTranslations("errors.fields");
  const errText = useErrorText();
  const locale = useLocale();
  const router = useRouter();
  const [step, setStep] = useState<Step>(initialStep);
  const [phone, setPhone] = useState(defaults.phone ?? "");
  const [code, setCode] = useState("      ");
  const [otpError, setOtpError] = useState<string>();
  const [cooldown, setCooldown] = useState(0);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const phoneForm = useForm<{ phone: string }>({
    resolver: zodResolver(z.object({ phone: phoneSchema })) as never,
    defaultValues: { phone: defaults.phone ?? "" },
  });

  const profileForm = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", village: "", district: "", state: "", language: defaults.language ?? locale },
  });

  const sendOtp = (raw: string) =>
    start(async () => {
      const res = await requestOtpAction(raw);
      if (!res.ok) {
        if (step === "phone") phoneForm.setError("phone", { message: errText(res.error, res.values) });
        else toast.error(errText(res.error, res.values));
        return;
      }
      setPhone(res.data.phone);
      setCooldown(res.data.cooldown);
      setCode("      ");
      setOtpError(undefined);
      setStep("otp");
      if (res.data.devCode) toast(t("devOtp", { code: res.data.devCode }), { description: t("devOtpHint"), duration: 30000 });
      else toast.success(t("otpSent"));
    });

  const verify = (value: string) => {
    const clean = value.replace(/\s/g, "");
    if (clean.length !== 6) {
      setOtpError(tf("otp"));
      return;
    }
    start(async () => {
      const res = await verifyOtpAction(phone, clean);
      if (!res.ok) {
        setOtpError(errText(res.error, res.values));
        setCode("      ");
        return;
      }
      if (res.data.needsProfile) {
        setStep("profile");
        return;
      }
      router.replace(next ?? res.data.home);
      router.refresh();
    });
  };

  const saveProfile = profileForm.handleSubmit((values) =>
    start(async () => {
      const res = await completeProfileAction(values);
      if (!res.ok) {
        toast.error(errText(res.error));
        return;
      }
      router.replace(next ?? res.data.home);
      router.refresh();
    }),
  );

  const stepIndex = STEPS.indexOf(step);
  const fieldErr = (m?: string) => (m ? (tf.has(m) ? tf(m) : m) : undefined);

  return (
    <div className="rounded-[10px] border border-border bg-surface p-5 sm:p-7">
      {/* Progress */}
      <ol className="mb-6 flex items-center gap-2" aria-label={t("progressLabel", { step: stepIndex + 1, total: 3 })}>
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 flex-col gap-1.5" aria-current={i === stepIndex ? "step" : undefined}>
            <span className={cn("h-1.5 rounded-full transition-colors duration-200", i <= stepIndex ? "bg-primary" : "bg-sunken")} />
            <span className={cn("text-xs font-semibold", i === stepIndex ? "text-ink" : "text-ink-3")}>{t(`steps.${s}`)}</span>
          </li>
        ))}
      </ol>

      {step === "phone" && (
        <form onSubmit={phoneForm.handleSubmit((v) => sendOtp(v.phone))} noValidate className="flex flex-col gap-5">
          <div>
            <h1 id="login-title" className="text-xl font-bold text-ink">
              {t("phoneTitle")}
            </h1>
            <p className="mt-1 text-ink-2">{t("phoneHint")}</p>
          </div>
          <Field label={t("phoneLabel")} htmlFor="phone" error={fieldErr(phoneForm.formState.errors.phone?.message)}>
            <div className="flex">
              <span className="inline-flex h-12 items-center rounded-l-[8px] border border-r-0 border-border-strong bg-sunken px-3 text-base font-semibold text-ink-2">+91</span>
              <Input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={14}
                placeholder="98765 43210"
                className="tnum rounded-l-none text-lg"
                aria-invalid={!!phoneForm.formState.errors.phone}
                aria-describedby="phone-desc"
                {...phoneForm.register("phone")}
              />
            </div>
          </Field>
          <Button type="submit" size="lg" block loading={pending}>
            {t("sendOtp")}
          </Button>
          <p className="text-sm text-ink-2">{t("privacy")}</p>
          {demoAccounts && (
            <div className="rounded-[8px] border border-dashed border-border-strong bg-sunken/60 p-4">
              <p className="text-sm font-semibold text-ink">{t("demo.title")}</p>
              <p className="mt-0.5 text-xs text-ink-2">{t("demo.hint")}</p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {demoAccounts.map((d) => (
                  <li key={d.phone}>
                    <button
                      type="button"
                      onClick={() => {
                        phoneForm.setValue("phone", d.phone, { shouldValidate: true });
                        sendOtp(d.phone);
                      }}
                      className="flex min-h-12 w-full flex-col items-start justify-center rounded-[8px] border border-border bg-surface px-3 py-1.5 text-left transition-colors hover:border-primary"
                    >
                      <span className="text-sm font-semibold text-ink">{d.label}</span>
                      <span className="tnum text-xs text-ink-2">{d.phone}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>
      )}

      {step === "otp" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify(code);
          }}
          className="flex flex-col gap-5"
          noValidate
        >
          <div>
            <h1 id="login-title" className="text-xl font-bold text-ink">
              {t("otpTitle")}
            </h1>
            <p className="mt-1 text-ink-2">
              {t("otpHint", { phone: `+91 ${phone.slice(0, 5)} ${phone.slice(5)}` })}{" "}
              <button type="button" className="font-semibold text-primary-ink underline underline-offset-4" onClick={() => setStep("phone")}>
                {t("changeNumber")}
              </button>
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <span id="otp-label" className="text-sm font-semibold text-ink">
              {t("otpLabel")}
            </span>
            <OtpInput value={code} onChange={setCode} onComplete={verify} invalid={!!otpError} disabled={pending} labelledBy="otp-label" boxLabel={(i) => t("otpBox", { n: i })} />
            {otpError && (
              <p className="text-sm font-medium text-low" role="alert">
                {otpError}
              </p>
            )}
          </div>
          <Button type="submit" size="lg" block loading={pending}>
            {t("verify")}
          </Button>
          <div className="flex items-center justify-between gap-3 text-sm">
            <button type="button" onClick={() => setStep("phone")} className="inline-flex min-h-12 items-center gap-1.5 font-semibold text-ink-2 hover:text-ink">
              <ArrowLeft className="size-4" aria-hidden /> {t("back")}
            </button>
            <Button type="button" variant="ghost" size="sm" disabled={cooldown > 0 || pending} onClick={() => sendOtp(phone)} aria-live="polite">
              {cooldown > 0 ? t("resendIn", { seconds: cooldown }) : t("resend")}
            </Button>
          </div>
        </form>
      )}

      {step === "profile" && (
        <form onSubmit={saveProfile} noValidate className="flex flex-col gap-4">
          <div>
            <h1 id="login-title" className="text-xl font-bold text-ink">
              {t("profileTitle")}
            </h1>
            <p className="mt-1 text-ink-2">{t("profileHint")}</p>
          </div>
          <Field label={t("name")} htmlFor="name" error={fieldErr(profileForm.formState.errors.name?.message)}>
            <Input id="name" autoComplete="name" aria-describedby="name-desc" aria-invalid={!!profileForm.formState.errors.name} {...profileForm.register("name")} />
          </Field>
          <Field label={t("village")} htmlFor="village" error={fieldErr(profileForm.formState.errors.village?.message)}>
            <Input id="village" aria-describedby="village-desc" aria-invalid={!!profileForm.formState.errors.village} {...profileForm.register("village")} />
          </Field>
          <Field label={t("district")} htmlFor="district" error={fieldErr(profileForm.formState.errors.district?.message)}>
            <Input id="district" autoComplete="address-level2" aria-describedby="district-desc" aria-invalid={!!profileForm.formState.errors.district} {...profileForm.register("district")} />
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-ink">{t("language")}</legend>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(languageNames).map(([code, name]) => {
                const selected = profileForm.watch("language") === code;
                return (
                  <label
                    key={code}
                    lang={code}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-3 text-base font-semibold transition-colors",
                      selected ? "border-primary bg-primary-tint text-primary-ink" : "border-border-strong bg-surface text-ink hover:bg-sunken",
                    )}
                  >
                    <input type="radio" value={code} className="sr-only" {...profileForm.register("language")} />
                    {name}
                    {selected && <Check className="size-4" aria-hidden />}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <Button type="submit" size="lg" block loading={pending} className="mt-2">
            {t("finish")}
          </Button>
        </form>
      )}
    </div>
  );
}
