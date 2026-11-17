"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Droplets, MapPin, Pencil, Plus, Sprout, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { FarmForm } from "@/components/farmer/farm-form";
import { useErrorText } from "@/components/use-action-error";
import { deleteFarm } from "@/app/app/actions";
import type { IRRIGATIONS } from "@/lib/validation/schemas";

interface FarmRow {
  id: string;
  label: string;
  surveyNumber: string;
  village: string;
  areaAcres: number;
  irrigation: (typeof IRRIGATIONS)[number];
  lastCrop: string;
  bookings: number;
}

export function FarmsManager({ farms, defaultVillage }: { farms: FarmRow[]; defaultVillage: string }) {
  const t = useTranslations();
  const router = useRouter();
  const errText = useErrorText();
  const [editing, setEditing] = useState<FarmRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<FarmRow | null>(null);
  const [pending, start] = useTransition();

  return (
    <div>
      <PageHeader
        title={t("farms.title")}
        actions={
          farms.length > 0 && (
            <Button onClick={() => setEditing("new")}>
              <Plus aria-hidden /> {t("farms.add")}
            </Button>
          )
        }
      />
      {farms.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title={t("farms.empty")}
          body={t("farms.emptyBody")}
          action={
            <Button onClick={() => setEditing("new")}>
              <Plus aria-hidden /> {t("farms.add")}
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {farms.map((f) => (
            <li key={f.id} className="flex flex-col rounded-[10px] border border-border bg-surface">
              <div className="flex-1 px-4 py-4 sm:px-5">
                <h2 className="text-base font-semibold text-ink">{f.label}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-2">
                  <MapPin className="size-4 shrink-0" aria-hidden /> {f.village}
                  {f.surveyNumber && <> · {f.surveyNumber}</>}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-2">
                  <Droplets className="size-4 shrink-0" aria-hidden />
                  <span className="tnum">{t("common.acres", { value: f.areaAcres })}</span> · {t(`irrigation.${f.irrigation}`)}
                </p>
                {f.lastCrop && (
                  <p className="mt-1 text-sm text-ink-2">
                    {t("farms.lastCrop")}: {f.lastCrop}
                  </p>
                )}
                <p className="mt-2 text-sm font-semibold text-ink">{t("farms.bookings", { count: f.bookings })}</p>
              </div>
              <div className="flex gap-2 border-t border-border px-3 py-2">
                <Button variant="ghost" onClick={() => setEditing(f)}>
                  <Pencil aria-hidden /> {t("common.edit")}
                </Button>
                <Button variant="ghost" className="text-low hover:text-low" onClick={() => (f.bookings > 0 ? toast.error(t("farms.cannotDelete")) : setDeleting(f))} aria-label={`${t("common.delete")}: ${f.label}`}>
                  <Trash2 aria-hidden /> {t("common.delete")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && (
          <DialogContent title={editing === "new" ? t("farms.add") : t("farms.edit")}>
            <FarmForm
              farmId={editing === "new" ? undefined : editing.id}
              defaultVillage={defaultVillage}
              initial={editing === "new" ? undefined : { ...editing, areaAcres: editing.areaAcres }}
              onCancel={() => setEditing(null)}
              onSaved={() => {
                setEditing(null);
                router.refresh();
              }}
            />
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        {deleting && (
          <DialogContent title={t("farms.deleteTitle")}>
            <p className="text-ink-2">{t("farms.deleteBody", { name: deleting.label })}</p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" size="lg" onClick={() => setDeleting(null)}>
                {t("common.cancel")}
              </Button>
              <Button
                variant="danger"
                size="lg"
                loading={pending}
                onClick={() =>
                  start(async () => {
                    const res = await deleteFarm(deleting.id);
                    if (!res.ok) {
                      toast.error(errText(res.error));
                      return;
                    }
                    toast.success(t("farms.deleted"));
                    setDeleting(null);
                    router.refresh();
                  })
                }
              >
                {t("common.delete")}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
