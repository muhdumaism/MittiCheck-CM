"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { FileText, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Retry button plus a list of report PDFs this device downloaded earlier (served from the service worker cache). */
export function OfflineActions() {
  const t = useTranslations("offline");
  const [saved, setSaved] = useState<{ url: string; name: string }[]>([]);

  useEffect(() => {
    if (!("caches" in window)) return;
    caches
      .open("mc-reports")
      .then(async (cache) => {
        const reqs = await cache.keys();
        const items = await Promise.all(
          reqs.map(async (r) => {
            const res = await cache.match(r);
            const disp = res?.headers.get("content-disposition") ?? "";
            const name = /filename="([^"]+)"/.exec(disp)?.[1]?.replace(/\.pdf$/, "") ?? new URL(r.url).pathname;
            return { url: r.url, name };
          }),
        );
        setSaved(items);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <Button size="lg" className="self-start" onClick={() => window.location.reload()}>
        <RotateCw aria-hidden /> {t("retry")}
      </Button>
      {saved.length > 0 && (
        <section aria-labelledby="saved">
          <h2 id="saved" className="mb-2 text-base font-semibold text-ink">
            {t("savedReports")}
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-[10px] border border-border bg-surface">
            {saved.map((s) => (
              <li key={s.url}>
                <a href={s.url} className="flex min-h-14 items-center gap-3 px-4 font-semibold text-ink hover:bg-sunken">
                  <FileText className="size-5 text-primary-ink" aria-hidden />
                  <span className="tnum">{s.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
