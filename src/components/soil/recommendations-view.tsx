import { useTranslations } from "next-intl";
import { CalendarRange, Zap } from "lucide-react";
import type { RecommendationSet } from "@/lib/soil/recommendations";

/** Renders stored recommendation keys in the viewer's language; crop params are translated too. */
export function RecommendationsView({ recs, crop }: { recs: RecommendationSet; crop: string }) {
  const t = useTranslations();
  const render = (key: string, params: Record<string, string | number>) => {
    const p = { ...params };
    if (typeof p.crop === "string") p.crop = t(`crops.${p.crop}`);
    return t.has(`recs.${key}`) ? t(`recs.${key}`, p) : key;
  };
  const groups = [
    { id: "now", title: t("reports.doNow", { crop: t(`crops.${crop}`) }), items: recs.now, icon: Zap },
    { id: "next", title: t("reports.nextSeason"), items: recs.next, icon: CalendarRange },
  ];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {groups.map((g) =>
        g.items.length === 0 ? null : (
          <section key={g.id} aria-labelledby={`recs-${g.id}`} className="rounded-[10px] border border-border bg-surface">
            <h3 id={`recs-${g.id}`} className="flex items-center gap-2 border-b border-border px-4 py-3 text-base font-semibold text-ink sm:px-5">
              <g.icon className={g.id === "now" ? "size-5 text-accent" : "size-5 text-primary-ink"} aria-hidden />
              {g.title}
            </h3>
            <ol className="divide-y divide-border">
              {g.items.map((r, i) => (
                <li key={r.id} className="flex gap-3 px-4 py-3 sm:px-5">
                  <span className="tnum mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-sunken text-xs font-bold text-ink-2">{i + 1}</span>
                  <p className="text-sm leading-relaxed text-ink sm:text-base">{render(r.key, r.params)}</p>
                </li>
              ))}
            </ol>
          </section>
        ),
      )}
    </div>
  );
}
