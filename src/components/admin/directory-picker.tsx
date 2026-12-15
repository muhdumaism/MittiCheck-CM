"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Check, Library, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useErrorText } from "@/components/use-action-error";
import { addDirectoryLabAction } from "@/app/labs/actions";

export interface DirectoryOption {
  id: string;
  name: string;
  district: string | null;
  state: string;
  nabl: boolean;
}

/** Admin → Labs: search the India lab directory (248 real labs) and add any of them as a bookable lab. */
export function DirectoryPicker({ labs, added }: { labs: DirectoryOption[]; added: string[] }) {
  const t = useTranslations("admin.directory");
  const router = useRouter();
  const errText = useErrorText();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [state, setState] = useState("");
  const [done, setDone] = useState<Set<string>>(new Set(added));
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const states = useMemo(() => [...new Set(labs.map((l) => l.state))].sort(), [labs]);
  const query = q.trim().toLowerCase();
  const results = labs.filter((l) => (!state || l.state === state) && (!query || [l.name, l.district, l.state].some((v) => v?.toLowerCase().includes(query))));

  const add = (id: string) => {
    setBusy(id);
    start(async () => {
      const res = await addDirectoryLabAction(id);
      setBusy(null);
      if (!res.ok) {
        toast.error(errText(res.error));
        return;
      }
      setDone((s) => new Set(s).add(id));
      toast.success(t("added", { code: res.data.code }));
      router.refresh();
    });
  };

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Library aria-hidden /> {t("button")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        {open && (
          <DialogContent variant="drawer" title={t("title")} description={t("description", { count: labs.length })}>
            <div className="flex flex-col gap-3">
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
                <div>
                  <label htmlFor="dir-q" className="sr-only">
                    {t("search")}
                  </label>
                  <Input id="dir-q" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="h-11 text-sm" />
                </div>
                <div>
                  <label htmlFor="dir-state" className="sr-only">
                    {t("state")}
                  </label>
                  <Select id="dir-state" value={state} onChange={(e) => setState(e.target.value)} className="h-11 text-sm">
                    <option value="">{t("anyState")}</option>
                    {states.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <p className="text-sm text-ink-2" aria-live="polite">
                {t("results", { count: results.length })}
              </p>
              <ul className="divide-y divide-border">
                {results.slice(0, 60).map((l) => {
                  const isAdded = done.has(l.id);
                  return (
                    <li key={l.id} className="flex items-center gap-3 py-2.5">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold leading-snug text-ink">{l.name}</span>
                        <span className="flex items-center gap-1.5 text-xs text-ink-2">
                          {[l.district, l.state].filter(Boolean).join(", ")}
                          {l.nabl && (
                            <span className="inline-flex items-center gap-0.5 text-ok">
                              <ShieldCheck className="size-3.5" aria-hidden /> NABL
                            </span>
                          )}
                        </span>
                      </span>
                      {isAdded ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-ok">
                          <Check className="size-4" aria-hidden /> {t("onApp")}
                        </span>
                      ) : (
                        <Button size="sm" variant="secondary" className="shrink-0" loading={pending && busy === l.id} disabled={pending} onClick={() => add(l.id)} aria-label={`${t("add")}: ${l.name}`}>
                          <Plus aria-hidden /> {t("add")}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
              {results.length > 60 && <p className="text-sm text-ink-2">{t("narrow")}</p>}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
