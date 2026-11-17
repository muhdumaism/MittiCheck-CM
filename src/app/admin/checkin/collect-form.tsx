"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { PackageCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { useErrorText } from "@/components/use-action-error";
import { collectSampleAction } from "@/app/admin/workflow-actions";

const CONDITIONS = ["NORMAL", "MOIST", "DRY", "CONTAMINATED"] as const;

/** "Collect sample": generates the sample code, moves the booking to SAMPLE_COLLECTED, then opens the printable label. */
export function CollectForm({ bookingId }: { bookingId: string }) {
  const t = useTranslations("admin.checkin");
  const errText = useErrorText();
  const router = useRouter();
  const [depth, setDepth] = useState("15");
  const [condition, setCondition] = useState<(typeof CONDITIONS)[number]>("NORMAL");
  const [pending, start] = useTransition();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await collectSampleAction({ bookingId, depthCm: Number(depth), condition });
          if (!res.ok) {
            toast.error(errText(res.error));
            return;
          }
          toast.success(t("collected", { code: res.data.sampleCode }));
          router.push(`/admin/samples/${res.data.sampleId}/label?print=1`);
        });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("depth")} htmlFor="depth">
          <Input id="depth" inputMode="numeric" value={depth} onChange={(e) => setDepth(e.target.value)} className="tnum" />
        </Field>
        <Field label={t("condition")} htmlFor="condition">
          <Select id="condition" value={condition} onChange={(e) => setCondition(e.target.value as (typeof CONDITIONS)[number])}>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {t(`conditions.${c}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Button type="submit" size="lg" loading={pending}>
        <PackageCheck aria-hidden /> {t("collect")}
      </Button>
    </form>
  );
}
