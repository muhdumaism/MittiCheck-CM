import { useTranslations } from "next-intl";
import { Ban } from "lucide-react";

/** Line diagrams drawn for MittiCheck. They use theme colours so they read in light and dark mode. */
const stroke = { stroke: "var(--ink-2)", strokeWidth: 2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function ZigZag() {
  const pts: [number, number][] = [
    [22, 22], [52, 70], [82, 26], [112, 72], [142, 24], [170, 68], [196, 30],
  ];
  return (
    <svg viewBox="0 0 220 96" className="h-auto w-full" aria-hidden>
      <rect x="8" y="8" width="204" height="80" rx="6" fill="var(--primary-tint)" stroke="var(--primary)" strokeWidth="1.5" />
      <polyline points={pts.map((p) => p.join(",")).join(" ")} {...stroke} strokeDasharray="5 5" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="5" fill="var(--accent)" />
      ))}
      <circle cx="196" cy="78" r="9" fill="none" stroke="var(--ink-3)" strokeWidth="1.5" />
      <path d="M190 72l12 12M202 72l-12 12" stroke="var(--ink-3)" strokeWidth="1.5" />
    </svg>
  );
}

function VPit() {
  return (
    <svg viewBox="0 0 220 96" className="h-auto w-full" aria-hidden>
      <path d="M8 30h62l40 52 40-52h62" {...stroke} />
      <path d="M70 30l40 52 40-52Z" fill="var(--sunken)" />
      <path d="M14 30c10-6 18-6 26 0M176 30c10-6 18-6 26 0" stroke="var(--primary)" strokeWidth="2" fill="none" />
      <path d="M170 30v52" stroke="var(--accent)" strokeWidth="1.5" />
      <path d="M165 30h10M165 82h10" stroke="var(--accent)" strokeWidth="1.5" />
      <text x="180" y="61" fontSize="12" fill="var(--ink)" fontWeight="700">15 cm</text>
    </svg>
  );
}

function Slice() {
  return (
    <svg viewBox="0 0 220 96" className="h-auto w-full" aria-hidden>
      <path d="M8 30h62l40 52 40-52h62" {...stroke} />
      <path d="M70 30l40 52 40-52Z" fill="var(--sunken)" />
      <path d="M150 30l-40 52 8 0 40-52Z" fill="var(--accent)" opacity="0.85" />
      <path d="M170 18l-14 10" stroke="var(--ink-2)" strokeWidth="2" />
      <rect x="168" y="8" width="34" height="10" rx="2" fill="var(--ink-2)" transform="rotate(-35 185 13)" />
      <text x="160" y="72" fontSize="12" fill="var(--ink)" fontWeight="700">2–3 cm</text>
    </svg>
  );
}

function Quarter() {
  return (
    <svg viewBox="0 0 220 96" className="h-auto w-full" aria-hidden>
      <circle cx="110" cy="48" r="38" fill="var(--sunken)" stroke="var(--ink-2)" strokeWidth="2" />
      <path d="M110 10v76M72 48h76" stroke="var(--ink-2)" strokeWidth="2" />
      <path d="M110 48V10a38 38 0 0 1 38 38Z" fill="var(--accent)" opacity="0.85" />
      <path d="M110 48v38a38 38 0 0 1-38-38Z" fill="var(--accent)" opacity="0.85" />
      <path d="M124 22l14 14M138 22l-14 14M82 60l14 14M96 60l-14 14" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

function Bag() {
  return (
    <svg viewBox="0 0 220 96" className="h-auto w-full" aria-hidden>
      <path d="M80 26h60l8 62H72Z" fill="var(--primary-tint)" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M86 26c4-10 44-10 48 0" {...stroke} />
      <rect x="88" y="46" width="44" height="26" rx="3" fill="var(--surface)" stroke="var(--ink-2)" strokeWidth="1.5" />
      <path d="M94 55h32M94 63h22" stroke="var(--ink-3)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="176" cy="30" r="12" fill="none" stroke="var(--medium)" strokeWidth="2" />
      <path d="M176 12v-4M176 52v-4M158 30h-4M198 30h-4" stroke="var(--medium)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const DIAGRAMS = [ZigZag, VPit, Slice, Quarter, Bag];
const KEYS = ["one", "two", "three", "four", "five"] as const;

export function SamplingGuide() {
  const t = useTranslations("book");
  return (
    <section aria-labelledby="sampling" className="flex flex-col gap-4">
      <div>
        <h2 id="sampling" className="text-lg font-bold text-ink">
          {t("sampleTitle")}
        </h2>
        <p className="mt-1 text-ink-2">{t("sampleIntro")}</p>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2">
        {KEYS.map((k, i) => {
          const Diagram = DIAGRAMS[i];
          return (
            <li key={k} className="flex flex-col gap-3 rounded-[10px] border border-border bg-surface p-4">
              <div className="rounded-[8px] bg-bg p-2">
                <Diagram />
              </div>
              <div className="flex gap-3">
                <span className="tnum inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-fg">{i + 1}</span>
                <div>
                  <h3 className="font-semibold text-ink">{t(`sampleSteps.${k}.title`)}</h3>
                  <p className="mt-0.5 text-sm text-ink-2">{t(`sampleSteps.${k}.body`)}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="flex items-start gap-2 rounded-[8px] border border-low/25 bg-low-bg px-4 py-3 text-sm text-ink">
        <Ban className="mt-0.5 size-4 shrink-0 text-low" aria-hidden />
        {t("sampleDont")}
      </p>
    </section>
  );
}
