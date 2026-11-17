"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select, Textarea } from "@/components/ui/input";
import { SlotPicker, type LabOption, type SlotValue } from "@/components/booking/slot-picker";
import { useErrorText } from "@/components/use-action-error";
import { CROP_KEYS } from "@/config/crops";
import { formatINR } from "@/lib/utils";
import { AddFarmForFarmer } from "../add-farm";
import { bookOnBehalfAction } from "../../actions";

export function BehalfForm({
  farmerId,
  village,
  farms: initialFarms,
  tests,
  labs,
}: {
  farmerId: string;
  village: string;
  farms: { id: string; label: string; village: string }[];
  tests: { id: string; name: string; nameHi: string; price: number }[];
  labs: LabOption[];
}) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const errText = useErrorText();
  const [farms, setFarms] = useState(initialFarms);
  const [farmId, setFarmId] = useState(initialFarms[0]?.id ?? "");
  const [testTypeId, setTestTypeId] = useState(tests[0]?.id ?? "");
  const [slot, setSlot] = useState<SlotValue>({ labId: labs[0]?.id ?? "", date: "", slotId: "" });
  const [crop, setCrop] = useState("");
  const [payment, setPayment] = useState<"PENDING" | "PAID" | "WAIVED">("PENDING");
  const [notes, setNotes] = useState("");
  const [pending, start] = useTransition();

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await bookOnBehalfAction({ farmerId, farmId, testTypeId, slotId: slot.slotId, plannedCrop: crop, paymentStatus: payment, notes });
          if (!res.ok) {
            toast.error(res.fieldErrors ? Object.values(res.fieldErrors).map((k) => (t.has(`errors.fields.${k}`) ? t(`errors.fields.${k}`) : k)).join(" ") : errText(res.error));
            return;
          }
          toast.success(t("admin.farmers.booked", { code: res.data.code }));
          router.push(`/admin/bookings?open=${res.data.id}`);
        });
      }}
    >
      <div className="grid gap-4 rounded-[10px] border border-border bg-surface p-4 sm:grid-cols-2">
        <Field label={t("book.steps.farm")} htmlFor="bh-farm">
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <Select id="bh-farm" value={farmId} onChange={(e) => setFarmId(e.target.value)} required>
                {farms.length === 0 && <option value="">{t("book.noFarms")}</option>}
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label} · {f.village}
                  </option>
                ))}
              </Select>
            </div>
            <AddFarmForFarmer
              farmerId={farmerId}
              defaultVillage={village}
              onAdded={(f) => {
                setFarms((xs) => [...xs, { id: f.id, label: f.label, village }]);
                setFarmId(f.id);
              }}
            />
          </div>
        </Field>
        <Field label={t("book.steps.test")} htmlFor="bh-test">
          <Select id="bh-test" value={testTypeId} onChange={(e) => setTestTypeId(e.target.value)}>
            {tests.map((x) => (
              <option key={x.id} value={x.id}>
                {locale === "hi" ? x.nameHi : x.name} · {formatINR(x.price, locale)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("bookings.crop")} htmlFor="bh-crop">
          <Select id="bh-crop" value={crop} onChange={(e) => setCrop(e.target.value)} required>
            <option value="">{t("errors.fields.crop")}</option>
            {CROP_KEYS.map((c) => (
              <option key={c} value={c}>
                {t(`crops.${c}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("admin.bookings.payment")} htmlFor="bh-pay">
          <Select id="bh-pay" value={payment} onChange={(e) => setPayment(e.target.value as typeof payment)}>
            {(["PENDING", "PAID", "WAIVED"] as const).map((p) => (
              <option key={p} value={p}>
                {t(`payment.${p}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="rounded-[10px] border border-border bg-surface p-4">
        <SlotPicker labs={labs} value={slot} onChange={setSlot} hideLabs={labs.length === 1} />
      </div>
      <Field label={t("admin.bookings.notes")} htmlFor="bh-notes" optional={t("common.optional")}>
        <Textarea id="bh-notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} className="text-sm" />
      </Field>
      <Button type="submit" size="lg" loading={pending} disabled={!farmId || !slot.slotId || !crop} className="self-start">
        {t("book.confirm")}
      </Button>
    </form>
  );
}
