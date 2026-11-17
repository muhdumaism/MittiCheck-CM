"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { useErrorText } from "@/components/use-action-error";
import { farmSchema, IRRIGATIONS, type FarmFormValues } from "@/lib/validation/schemas";
import { saveFarm } from "@/app/app/actions";

export function FarmForm({
  initial,
  farmId,
  defaultVillage,
  onSaved,
  onCancel,
  idPrefix = "farm",
}: {
  initial?: Partial<FarmFormValues>;
  farmId?: string;
  defaultVillage?: string;
  onSaved: (farm: { id: string; label: string; values: FarmFormValues }) => void;
  onCancel?: () => void;
  idPrefix?: string;
}) {
  const t = useTranslations();
  const tf = useTranslations("errors.fields");
  const errText = useErrorText();
  const [pending, start] = useTransition();
  const form = useForm<FarmFormValues>({
    resolver: zodResolver(farmSchema) as never,
    defaultValues: { label: "", surveyNumber: "", village: defaultVillage ?? "", areaAcres: "" as unknown as number, irrigation: "RAINFED", lastCrop: "", ...initial },
  });
  const e = form.formState.errors;
  const msg = (m?: string) => (m ? (tf.has(m) ? tf(m) : m) : undefined);
  const id = (n: string) => `${idPrefix}-${n}`;

  const submit = form.handleSubmit((values) =>
    start(async () => {
      const res = await saveFarm(values, farmId);
      if (!res.ok) {
        if (res.fieldErrors) for (const [k, v] of Object.entries(res.fieldErrors)) form.setError(k as keyof FarmFormValues, { message: v });
        toast.error(errText(res.error));
        return;
      }
      toast.success(t("farms.saved"));
      onSaved({ ...res.data, values });
    }),
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label={t("farms.label")} htmlFor={id("label")} error={msg(e.label?.message)} className="sm:col-span-2">
        <Input id={id("label")} placeholder={t("farms.labelPlaceholder")} aria-invalid={!!e.label} aria-describedby={`${id("label")}-desc`} {...form.register("label")} />
      </Field>
      <Field label={t("farms.village")} htmlFor={id("village")} error={msg(e.village?.message)}>
        <Input id={id("village")} aria-invalid={!!e.village} aria-describedby={`${id("village")}-desc`} {...form.register("village")} />
      </Field>
      <Field label={t("farms.survey")} htmlFor={id("survey")} optional={t("common.optional")}>
        <Input id={id("survey")} {...form.register("surveyNumber")} />
      </Field>
      <Field label={t("farms.area")} htmlFor={id("area")} error={msg(e.areaAcres?.message)}>
        <Input id={id("area")} inputMode="decimal" className="tnum" aria-invalid={!!e.areaAcres} aria-describedby={`${id("area")}-desc`} {...form.register("areaAcres")} />
      </Field>
      <Field label={t("farms.irrigation")} htmlFor={id("irrigation")} error={msg(e.irrigation?.message)}>
        <Select id={id("irrigation")} {...form.register("irrigation")}>
          {IRRIGATIONS.map((i) => (
            <option key={i} value={i}>
              {t(`irrigation.${i}`)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t("farms.lastCrop")} htmlFor={id("lastCrop")} optional={t("common.optional")} className="sm:col-span-2">
        <Input id={id("lastCrop")} {...form.register("lastCrop")} />
      </Field>
      <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t("common.cancel")}
          </Button>
        )}
        <Button type="submit" loading={pending}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}
