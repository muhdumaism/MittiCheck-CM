"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Building2, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/states";
import { useErrorText } from "@/components/use-action-error";
import { cn } from "@/lib/utils";
import { saveLabAction } from "../manage-actions";

interface Lab {
  id: string;
  name: string;
  code: string;
  address: string;
  district: string;
  state: string;
  phone: string;
  openTime: string;
  closeTime: string;
  isActive: boolean;
  staff: number;
  slots: number;
}

const EMPTY = { name: "", code: "", address: "", district: "", state: "", phone: "", openTime: "09:30", closeTime: "17:30", isActive: true };

export function LabsManager({ labs }: { labs: Lab[] }) {
  const t = useTranslations("admin.labs");
  const [editing, setEditing] = useState<Lab | "new" | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <Button className="self-start" onClick={() => setEditing("new")}>
        <Plus aria-hidden /> {t("add")}
      </Button>
      {labs.length === 0 ? (
        <EmptyState icon={Building2} title={t("empty")} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {labs.map((l) => (
            <li key={l.id} className={cn("flex flex-col rounded-[10px] border border-border bg-surface", !l.isActive && "opacity-70")}>
              <div className="flex-1 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
                  {l.code} · {l.isActive ? t("active") : t("inactive")}
                </p>
                <h2 className="mt-0.5 text-base font-semibold text-ink">{l.name}</h2>
                <p className="mt-1 text-sm text-ink-2">{l.address}</p>
                <p className="tnum mt-1 text-sm text-ink-2">
                  {l.district}, {l.state} · {l.phone} · {l.openTime}–{l.closeTime}
                </p>
                <p className="mt-2 text-sm text-ink">{t("counts", { staff: l.staff, slots: l.slots })}</p>
              </div>
              <div className="border-t border-border px-3 py-2">
                <Button variant="ghost" size="sm" onClick={() => setEditing(l)}>
                  <Pencil aria-hidden /> {t("edit")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && (
          <DialogContent title={editing === "new" ? t("add") : t("edit")}>
            <LabForm lab={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function LabForm({ lab, onDone }: { lab?: Lab; onDone: () => void }) {
  const t = useTranslations("admin.labs");
  const tc = useTranslations("common");
  const tf = useTranslations("errors.fields");
  const router = useRouter();
  const errText = useErrorText();
  const [form, setForm] = useState(lab ? { name: lab.name, code: lab.code, address: lab.address, district: lab.district, state: lab.state, phone: lab.phone, openTime: lab.openTime, closeTime: lab.closeTime, isActive: lab.isActive } : EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const err = (k: string) => (errors[k] ? (tf.has(errors[k]) ? tf(errors[k]) : errors[k]) : undefined);
  const field = (k: keyof typeof form, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, className?: string) => (
    <Field label={label} htmlFor={`lab-${k}`} error={err(k)} className={className}>
      <Input id={`lab-${k}`} value={String(form[k])} onChange={set(k)} aria-invalid={!!errors[k]} aria-describedby={`lab-${k}-desc`} {...extra} />
    </Field>
  );

  return (
    <form
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveLabAction(form, lab?.id);
          if (!res.ok) {
            setErrors(res.fieldErrors ?? {});
            toast.error(errText(res.error));
            return;
          }
          toast.success(t("saved"));
          router.refresh();
          onDone();
        });
      }}
    >
      {field("name", t("name"), {}, "sm:col-span-2")}
      {field("code", t("code"), { maxLength: 5, className: "uppercase" })}
      {field("phone", t("phone"), { type: "tel", inputMode: "tel" })}
      {field("address", t("address"), {}, "sm:col-span-2")}
      {field("district", t("district"))}
      {field("state", t("state"))}
      {field("openTime", t("opens"), { type: "time" })}
      {field("closeTime", t("closes"), { type: "time" })}
      <label className="flex min-h-12 items-center gap-2 text-sm font-semibold text-ink sm:col-span-2">
        <input type="checkbox" checked={form.isActive} onChange={set("isActive")} className="size-5 accent-[var(--primary)]" />
        {t("isActive")}
      </label>
      <div className="sm:col-span-2">
        <Button type="submit" loading={pending}>
          {tc("save")}
        </Button>
      </div>
    </form>
  );
}
