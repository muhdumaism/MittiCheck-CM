"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useErrorText } from "@/components/use-action-error";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { assignStaffLabAction, inviteStaffAction, setStaffActiveAction } from "../manage-actions";

interface Staff {
  id: string;
  name: string;
  phone: string;
  role: "STAFF" | "ADMIN" | "FARMER";
  isActive: boolean;
  labId: string;
}

export function StaffManager({ staff, labs, meId }: { staff: Staff[]; labs: { id: string; name: string }[]; meId: string }) {
  const t = useTranslations("admin.staff");
  const tr = useTranslations("admin.roles");
  const router = useRouter();
  const errText = useErrorText();
  const [inviting, setInviting] = useState(false);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast.error(errText(res.error));
      else {
        toast.success(msg);
        router.refresh();
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <Button className="self-start" onClick={() => setInviting(true)}>
        <UserPlus aria-hidden /> {t("invite")}
      </Button>
      <div className="relative min-w-0 overflow-x-auto rounded-[10px] border border-border bg-surface">
        <table className={cn("w-full min-w-[720px] text-sm", pending && "opacity-60")}>
          <caption className="sr-only">{t("title")}</caption>
          <thead className="border-b border-border bg-sunken text-left text-xs font-semibold uppercase tracking-wide text-ink-2">
            <tr>
              <th scope="col" className="px-3 py-2.5">{t("name")}</th>
              <th scope="col" className="px-3 py-2.5">{t("phone")}</th>
              <th scope="col" className="px-3 py-2.5">{t("role")}</th>
              <th scope="col" className="px-3 py-2.5">{t("lab")}</th>
              <th scope="col" className="px-3 py-2.5">{t("status")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {staff.map((s) => (
              <tr key={s.id} className={cn(!s.isActive && "text-ink-2")}>
                <td className="px-3 py-2.5 font-semibold text-ink">{s.name}</td>
                <td className="tnum px-3 py-2.5">{formatPhone(s.phone)}</td>
                <td className="px-3 py-2.5">{tr(s.role)}</td>
                <td className="px-3 py-2.5">
                  <label className="sr-only" htmlFor={`lab-${s.id}`}>
                    {t("lab")}
                  </label>
                  <Select id={`lab-${s.id}`} value={s.labId} onChange={(e) => run(() => assignStaffLabAction(s.id, e.target.value), t("labAssigned"))} className="h-10 min-w-48 text-sm">
                    {!s.labId && <option value="">{t("noLab")}</option>}
                    {labs.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </Select>
                </td>
                <td className="px-3 py-2.5">
                  {s.id === meId ? (
                    <span className="text-xs text-ink-2">{t("you")}</span>
                  ) : (
                    <Button size="sm" variant={s.isActive ? "danger-outline" : "secondary"} onClick={() => run(() => setStaffActiveAction(s.id, !s.isActive), s.isActive ? t("deactivated") : t("activated"))}>
                      {s.isActive ? t("deactivate") : t("activate")}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={inviting} onOpenChange={setInviting}>
        {inviting && (
          <DialogContent title={t("invite")} description={t("inviteHint")}>
            <InviteForm labs={labs} onDone={() => setInviting(false)} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function InviteForm({ labs, onDone }: { labs: { id: string; name: string }[]; onDone: () => void }) {
  const t = useTranslations("admin.staff");
  const tr = useTranslations("admin.roles");
  const tf = useTranslations("errors.fields");
  const router = useRouter();
  const errText = useErrorText();
  const [form, setForm] = useState({ name: "", phone: "", labId: labs[0]?.id ?? "", role: "STAFF" as "STAFF" | "ADMIN" });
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
          const res = await inviteStaffAction(form);
          if (!res.ok) {
            setErrors(res.fieldErrors ?? {});
            toast.error(errText(res.error));
            return;
          }
          toast.success(t("invited"));
          router.refresh();
          onDone();
        });
      }}
    >
      <Field label={t("name")} htmlFor="inv-name" error={err("name")} className="sm:col-span-2">
        <Input id="inv-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} aria-invalid={!!errors.name} aria-describedby="inv-name-desc" />
      </Field>
      <Field label={t("phone")} htmlFor="inv-phone" error={err("phone")}>
        <Input id="inv-phone" type="tel" inputMode="numeric" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="tnum" aria-invalid={!!errors.phone} aria-describedby="inv-phone-desc" />
      </Field>
      <Field label={t("role")} htmlFor="inv-role">
        <Select id="inv-role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as "STAFF" | "ADMIN" }))}>
          <option value="STAFF">{tr("STAFF")}</option>
          <option value="ADMIN">{tr("ADMIN")}</option>
        </Select>
      </Field>
      <Field label={t("lab")} htmlFor="inv-lab" error={err("labId")} className="sm:col-span-2">
        <Select id="inv-lab" value={form.labId} onChange={(e) => setForm((f) => ({ ...f, labId: e.target.value }))}>
          {labs.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" loading={pending}>
          {t("sendInvite")}
        </Button>
      </div>
    </form>
  );
}
