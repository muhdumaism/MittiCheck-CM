"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useErrorText } from "@/components/use-action-error";
import { PARAMETER_KEYS } from "@/config/soil-ranges";
import { cn, formatINR } from "@/lib/utils";
import { saveTestTypeAction } from "../manage-actions";

interface TestType {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  descriptionHi: string;
  price: number;
  turnaroundDays: number;
  parameters: string[];
  isActive: boolean;
  bookings: number;
}

export function TestTypesManager({ tests }: { tests: TestType[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const [editing, setEditing] = useState<TestType | "new" | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <Button className="self-start" onClick={() => setEditing("new")}>
        <Plus aria-hidden /> {t("admin.testTypes.add")}
      </Button>
      <div className="relative min-w-0 overflow-x-auto rounded-[10px] border border-border bg-surface">
        <table className="w-full min-w-[720px] text-sm">
          <caption className="sr-only">{t("admin.testTypes.title")}</caption>
          <thead className="border-b border-border bg-sunken text-left text-xs font-semibold uppercase tracking-wide text-ink-2">
            <tr>
              <th scope="col" className="px-3 py-2.5">{t("admin.testTypes.name")}</th>
              <th scope="col" className="px-3 py-2.5 text-right">{t("admin.testTypes.price")}</th>
              <th scope="col" className="px-3 py-2.5 text-right">{t("admin.testTypes.turnaround")}</th>
              <th scope="col" className="px-3 py-2.5">{t("admin.testTypes.parameters")}</th>
              <th scope="col" className="px-3 py-2.5">{t("admin.labs.isActive")}</th>
              <th scope="col" className="px-3 py-2.5"><span className="sr-only">{t("common.actions")}</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tests.map((x) => (
              <tr key={x.id} className={cn(!x.isActive && "text-ink-2")}>
                <td className="px-3 py-2.5">
                  <span className="block font-semibold text-ink">{locale === "hi" ? x.nameHi : x.name}</span>
                  <span className="block text-xs text-ink-2">{t("admin.testTypes.bookings", { count: x.bookings })}</span>
                </td>
                <td className="tnum px-3 py-2.5 text-right">{formatINR(x.price, locale)}</td>
                <td className="tnum px-3 py-2.5 text-right">{t("common.days", { count: x.turnaroundDays })}</td>
                <td className="px-3 py-2.5 text-xs">{x.parameters.map((p) => t(`params.short.${p}`)).join(", ")}</td>
                <td className="px-3 py-2.5">{x.isActive ? t("common.yes") : t("common.no")}</td>
                <td className="px-3 py-2.5 text-right">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(x)} aria-label={`${t("common.edit")}: ${x.name}`}>
                    <Pencil aria-hidden /> {t("common.edit")}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && (
          <DialogContent title={editing === "new" ? t("admin.testTypes.add") : t("admin.testTypes.edit")}>
            <TestTypeForm test={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function TestTypeForm({ test, onDone }: { test?: TestType; onDone: () => void }) {
  const t = useTranslations();
  const tf = useTranslations("errors.fields");
  const router = useRouter();
  const errText = useErrorText();
  const [form, setForm] = useState({
    name: test?.name ?? "",
    nameHi: test?.nameHi ?? "",
    description: test?.description ?? "",
    descriptionHi: test?.descriptionHi ?? "",
    price: test?.price ?? 200,
    turnaroundDays: test?.turnaroundDays ?? 7,
    parameters: test?.parameters ?? ["ph", "ec", "oc", "n", "p", "k"],
    isActive: test?.isActive ?? true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const err = (k: string) => (errors[k] ? (tf.has(errors[k]) ? tf(errors[k]) : errors[k]) : undefined);

  return (
    <form
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveTestTypeAction(form as never, test?.id);
          if (!res.ok) {
            setErrors(res.fieldErrors ?? {});
            toast.error(errText(res.error));
            return;
          }
          toast.success(t("admin.testTypes.saved"));
          router.refresh();
          onDone();
        });
      }}
    >
      <Field label={t("admin.testTypes.nameEn")} htmlFor="tt-name" error={err("name")}>
        <Input id="tt-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
      </Field>
      <Field label={t("admin.testTypes.nameHi")} htmlFor="tt-namehi" error={err("nameHi")}>
        <Input id="tt-namehi" lang="hi" value={form.nameHi} onChange={(e) => setForm((f) => ({ ...f, nameHi: e.target.value }))} />
      </Field>
      <Field label={t("admin.testTypes.descEn")} htmlFor="tt-desc" error={err("description")} className="sm:col-span-2">
        <Textarea id="tt-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="min-h-20 text-sm" />
      </Field>
      <Field label={t("admin.testTypes.descHi")} htmlFor="tt-deschi" className="sm:col-span-2">
        <Textarea id="tt-deschi" lang="hi" value={form.descriptionHi} onChange={(e) => setForm((f) => ({ ...f, descriptionHi: e.target.value }))} className="min-h-20 text-sm" />
      </Field>
      <Field label={t("admin.testTypes.priceRs")} htmlFor="tt-price" error={err("price")}>
        <Input id="tt-price" inputMode="numeric" className="tnum" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value.replace(/\D/g, "")) || 0 }))} />
      </Field>
      <Field label={t("admin.testTypes.turnaroundDays")} htmlFor="tt-tat" error={err("turnaroundDays")}>
        <Input id="tt-tat" inputMode="numeric" className="tnum" value={form.turnaroundDays} onChange={(e) => setForm((f) => ({ ...f, turnaroundDays: Number(e.target.value.replace(/\D/g, "")) || 0 }))} />
      </Field>
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-semibold text-ink">{t("admin.testTypes.parameters")}</legend>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {PARAMETER_KEYS.map((p) => (
            <label key={p} className="flex min-h-11 items-center gap-2 rounded-[8px] border border-border px-2.5 text-sm">
              <input
                type="checkbox"
                checked={form.parameters.includes(p)}
                onChange={(e) => setForm((f) => ({ ...f, parameters: e.target.checked ? [...f.parameters, p] : f.parameters.filter((x) => x !== p) }))}
                className="size-4 accent-[var(--primary)]"
              />
              {t(`params.${p}`)}
            </label>
          ))}
        </div>
        {err("parameters") && <p className="mt-1 text-sm text-low">{err("parameters")}</p>}
      </fieldset>
      <label className="flex min-h-12 items-center gap-2 text-sm font-semibold text-ink sm:col-span-2">
        <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} className="size-5 accent-[var(--primary)]" />
        {t("admin.testTypes.offered")}
      </label>
      <div className="sm:col-span-2">
        <Button type="submit" loading={pending}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}
