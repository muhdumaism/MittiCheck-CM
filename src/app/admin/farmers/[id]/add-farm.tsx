"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useErrorText } from "@/components/use-action-error";
import { farmSchema, IRRIGATIONS, type FarmFormValues } from "@/lib/validation/schemas";
import { adminSaveFarmAction } from "../actions";

export function AddFarmForFarmer({ farmerId, defaultVillage, onAdded }: { farmerId: string; defaultVillage: string; onAdded?: (farm: { id: string; label: string }) => void }) {
  const t = useTranslations();
  const tf = useTranslations("errors.fields");
  const router = useRouter();
  const errText = useErrorText();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const form = useForm<FarmFormValues>({
    resolver: zodResolver(farmSchema) as never,
    defaultValues: { label: "", surveyNumber: "", village: defaultVillage, areaAcres: "" as unknown as number, irrigation: "RAINFED", lastCrop: "" },
  });
  const e = form.formState.errors;
  const msg = (m?: string) => (m ? (tf.has(m) ? tf(m) : m) : undefined);

  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        <Plus aria-hidden /> {t("farms.add")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        {open && (
          <DialogContent title={t("farms.add")}>
            <form
              noValidate
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(ev) => {
                // This dialog can sit inside another form (book on behalf); don't let its submit bubble up through the portal.
                ev.stopPropagation();
                void form.handleSubmit((values) =>
                  start(async () => {
                    const res = await adminSaveFarmAction(farmerId, values);
                    if (!res.ok) {
                      toast.error(errText(res.error));
                      return;
                    }
                    toast.success(t("farms.saved"));
                    setOpen(false);
                    form.reset();
                    onAdded?.(res.data);
                    router.refresh();
                  }),
                )(ev);
              }}
            >
              <Field label={t("farms.label")} htmlFor="af-label" error={msg(e.label?.message)} className="sm:col-span-2">
                <Input id="af-label" aria-invalid={!!e.label} aria-describedby="af-label-desc" {...form.register("label")} />
              </Field>
              <Field label={t("farms.village")} htmlFor="af-village" error={msg(e.village?.message)}>
                <Input id="af-village" aria-invalid={!!e.village} aria-describedby="af-village-desc" {...form.register("village")} />
              </Field>
              <Field label={t("farms.survey")} htmlFor="af-survey" optional={t("common.optional")}>
                <Input id="af-survey" {...form.register("surveyNumber")} />
              </Field>
              <Field label={t("farms.area")} htmlFor="af-area" error={msg(e.areaAcres?.message)}>
                <Input id="af-area" inputMode="decimal" className="tnum" aria-invalid={!!e.areaAcres} aria-describedby="af-area-desc" {...form.register("areaAcres")} />
              </Field>
              <Field label={t("farms.irrigation")} htmlFor="af-irr">
                <Select id="af-irr" {...form.register("irrigation")}>
                  {IRRIGATIONS.map((i) => (
                    <option key={i} value={i}>
                      {t(`irrigation.${i}`)}
                    </option>
                  ))}
                </Select>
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
