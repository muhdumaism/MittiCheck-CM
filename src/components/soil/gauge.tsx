import type { ParamKey, SoilRanges } from "@/lib/soil/ratings";
import { gaugeGeometry } from "@/lib/soil/ratings";
import { cn } from "@/lib/utils";

const FILL = { low: "var(--low-bg)", medium: "var(--medium-bg)", ok: "var(--ok-bg)" } as const;
const EDGE = { low: "var(--low)", medium: "var(--medium)", ok: "var(--ok)" } as const;

/** Small horizontal gauge: the Low/Medium/High bands with a marker at the value. Decorative; the value and rating are shown as text alongside. */
export function Gauge({ param, value, ranges, className }: { param: ParamKey; value: number; ranges: SoilRanges; className?: string }) {
  const { segments, marker } = gaugeGeometry(param, value, ranges);
  return (
    <svg viewBox="0 0 200 18" preserveAspectRatio="none" className={cn("h-[18px] w-full", className)} aria-hidden focusable="false">
      {segments.map((s, i) => (
        <g key={i}>
          <rect x={s.start * 200} y={5} width={Math.max(0, (s.end - s.start) * 200)} height={8} fill={FILL[s.tone]} />
          <rect x={s.start * 200} y={11} width={Math.max(0, (s.end - s.start) * 200)} height={2} fill={EDGE[s.tone]} opacity={0.55} />
        </g>
      ))}
      <rect x={Math.min(197, Math.max(0, marker * 200 - 1.5))} y={1} width={3} height={16} rx={1.5} fill="var(--ink)" />
    </svg>
  );
}
