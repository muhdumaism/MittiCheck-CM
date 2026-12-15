"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * Landing hero scene: a farm field in perspective, strips of land running to the horizon.
 * Each strip is bare soil until it is hovered, tapped or focused; then its crop grows along the
 * whole strip and a tag shows the soil pH it prefers (SOIL CARE Dataset E: ICAR / TNAU guidance).
 */
const CROPS = [
  { key: "groundnut", ph: [6.0, 7.0], draw: "groundnut", soil: "var(--cf-soil)" },
  { key: "wheat", ph: [6.0, 7.5], draw: "wheat", soil: "var(--cf-soil2)" },
  { key: "sugarcane", ph: [6.5, 7.5], draw: "cane", soil: "var(--cf-soil)" },
  { key: "paddy", ph: [5.5, 6.5], draw: "paddy", soil: "var(--cf-water)" },
  { key: "cotton", ph: [6.0, 8.0], draw: "cotton", soil: "var(--cf-soil2)" },
  { key: "maize", ph: [5.5, 7.5], draw: "maize", soil: "var(--cf-soil)" },
  { key: "tomato", ph: [6.0, 7.0], draw: "tomato", soil: "var(--cf-soil2)" },
] as const;

/* Each plant is drawn at a local origin: (0,0) is where it meets the soil, about 80 units tall. Static artwork. */
const DRAW: Record<string, string> = {
  wheat: (() => {
    let s = "";
    for (let i = -2; i <= 2; i++) {
      const x = i * 5, tx = i * 7;
      s += `<path d="M${x} 0 Q ${x + i} -26 ${tx} -46" stroke="var(--cf-stem)" stroke-width="2.2" fill="none"/>`;
      for (let k = 0; k < 5; k++) s += `<ellipse cx="${tx + (k % 2 ? 2.2 : -2.2)}" cy="${-49 - k * 4.4}" rx="2.4" ry="3.8" fill="var(--cf-gold)"/>`;
    }
    return s;
  })(),
  paddy: (() => {
    let s = "";
    for (const a of [-38, -22, -8, 0, 8, 22, 38]) {
      const r = (a * Math.PI) / 180;
      s += `<path d="M0 0 Q ${Math.sin(r) * 15} ${-Math.cos(r) * 35} ${Math.sin(r) * 50} ${-Math.cos(r) * 50}" stroke="${Math.abs(a) > 20 ? "var(--cf-leaf2)" : "var(--cf-leaf)"}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
    return s + `<path d="M2 -48 q 6 4 9 14 M-10 -42 q 5 4 7 12" stroke="var(--cf-gold)" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="2 2.2"/>`;
  })(),
  cane: (() => {
    let s = "";
    for (const [x, h] of [[-8, 84], [0, 98], [8, 80]]) {
      s += `<rect x="${x - 2.8}" y="${-h}" width="5.6" height="${h}" rx="2" fill="var(--cf-stem)"/>`;
      for (let y = -13; y > -h; y -= 14) s += `<path d="M${x - 2.8} ${y} h5.6" stroke="var(--cf-leaf2)" stroke-width="1.5"/>`;
      s += `<path d="M${x} ${-h} q ${x < 0 ? -18 : 18} 7 ${x < 0 ? -26 : 26} 26" stroke="var(--cf-leaf)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
    return s;
  })(),
  cotton: (() => {
    let s = `<path d="M0 0 V -22" stroke="var(--cf-wood)" stroke-width="3"/>`;
    for (const [x, y, r] of [[-11, -26, 11], [10, -28, 12], [0, -38, 13], [-3, -20, 10]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${y < -34 ? "var(--cf-leaf)" : "var(--cf-leaf2)"}"/>`;
    for (const [x, y] of [[-12, -35], [9, -38], [0, -48], [14, -24], [-15, -22]]) s += `<circle cx="${x}" cy="${y}" r="5.2" fill="var(--cf-white)"/>`;
    return s;
  })(),
  tomato: (() => {
    let s = `<path d="M9 2 V -58" stroke="var(--cf-wood)" stroke-width="2.4"/>`;
    for (const [x, y, r] of [[-7, -19, 10], [5, -30, 11], [-4, -42, 10], [3, -51, 8]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${y < -36 ? "var(--cf-leaf)" : "var(--cf-leaf2)"}"/>`;
    for (const [x, y] of [[-10, -14], [7, -24], [-5, -35], [10, -40], [0, -21]]) s += `<circle cx="${x}" cy="${y}" r="4.6" fill="var(--cf-red)"/>`;
    return s;
  })(),
  maize: (() => {
    let s = `<path d="M0 0 V -92" stroke="var(--cf-stem)" stroke-width="4.6" stroke-linecap="round"/>`;
    for (const [y, d] of [[-22, -1], [-36, 1], [-52, -1], [-66, 1]]) s += `<path d="M0 ${y} q ${d * 16} -5 ${d * 26} 9" stroke="var(--cf-leaf)" stroke-width="4.2" fill="none" stroke-linecap="round"/>`;
    s += `<ellipse cx="6" cy="-46" rx="4.2" ry="11" fill="var(--cf-yellow)"/>`;
    for (const a of [-30, -10, 10, 30]) s += `<path d="M0 -92 l ${Math.sin((a * Math.PI) / 180) * 12} ${-Math.cos((a * Math.PI) / 180) * 12}" stroke="var(--cf-gold)" stroke-width="1.8" stroke-linecap="round"/>`;
    return s;
  })(),
  groundnut: (() => {
    let s = "";
    for (const [x, y] of [[-15, -10], [15, -10], [-9, -22], [9, -22], [0, -30], [-18, -20], [18, -20]]) {
      s += `<path d="M0 0 Q ${x * 0.4} ${y * 0.6} ${x} ${y}" stroke="var(--cf-stem)" stroke-width="2" fill="none"/>`;
      s += `<ellipse cx="${x - 3}" cy="${y}" rx="3.8" ry="6" fill="var(--cf-leaf)"/><ellipse cx="${x + 3}" cy="${y}" rx="3.8" ry="6" fill="var(--cf-leaf2)"/>`;
    }
    return s + `<circle cx="-6" cy="-14" r="2.8" fill="var(--cf-yellow)"/><circle cx="7" cy="-17" r="2.8" fill="var(--cf-yellow)"/>`;
  })(),
};

/* Scene geometry (viewBox units). The field runs from the front edge (y = H) back to the horizon (y = HY).
   The SVG fills the hero with "slice", so only part of the width is visible; the strips are laid out across
   exactly that visible part (measured on the client), so every crop is reachable on any screen. */
const W = 1200, H = 600, HY = 330;
const VX = 600; // vanishing point x
const BACK_SPREAD = 0.16; // how much the strips spread at the horizon
const DEPTHS = 9; // rows of plants from horizon to front

const atDepth = (frontX: number, d: number) => {
  const backX = VX + (frontX - VX) * BACK_SPREAD;
  return backX + (frontX - backX) * d;
};
const yAt = (d: number) => HY + (H - HY) * d;

interface Strip {
  path: string;
  furrows: string;
  plants: { x: number; y: number; s: number }[];
  tag: { x: number; y: number };
}

/** The tag is drawn about 310px wide on screen, whatever the zoom. */
const tagScaleFor = (unitPx: number) => Math.min(1.25, Math.max(0.55, 1.5 / unitPx));

/** vw: visible width in viewBox units; unitPx: screen pixels per viewBox unit. */
function buildStrips(vw: number, unitPx: number): Strip[] {
  const n = CROPS.length;
  const left = VX - vw / 2, sw = vw / n;
  const front = Array.from({ length: n + 1 }, (_, i) => left + i * sw + (i === 0 ? -sw : i === n ? sw : 0)); // outer strips run past the edges
  const stripPx = sw * unitPx;
  const across = stripPx < 70 ? [0.5] : stripPx < 130 ? [0.3, 0.7] : [0.2, 0.5, 0.8];
  const plantScale = Math.min(1, Math.max(0.42, stripPx / (across.length * 60)));
  return CROPS.map((_, i) => {
    const l = front[i], r = front[i + 1];
    const path = `M${atDepth(l, 0)} ${HY} L${atDepth(r, 0)} ${HY} L${r} ${H} L${l} ${H} Z`;
    let furrows = "";
    for (const f of [0.25, 0.5, 0.75]) furrows += `M${atDepth(l + (r - l) * f, 0)} ${HY} L${l + (r - l) * f} ${H} `;
    const plants: Strip["plants"] = [];
    const visL = Math.max(l, left), visR = Math.min(r, left + vw); // plant only the part that is on screen
    for (let k = 1; k <= DEPTHS; k++) {
      const d = (k / DEPTHS) ** 1.35; // rows closer together near the horizon
      for (const f of across) plants.push({ x: atDepth(visL + (visR - visL) * f, d), y: yAt(d), s: (0.12 + 0.95 * d) * plantScale });
    }
    const d = 0.78;
    const tagHalf = 104 * tagScaleFor(unitPx);
    const cx = (atDepth(visL, d) + atDepth(visR, d)) / 2;
    const tx = Math.min(left + vw - tagHalf - 8, Math.max(left + tagHalf + 8, cx));
    return { path, furrows, plants, tag: { x: tx, y: yAt(d) - 110 * plantScale - 30 } };
  });
}

export function CropField() {
  const t = useTranslations();
  const ref = useRef<HTMLDivElement>(null);
  // Desktop-shaped default for the server render; replaced by the measured view after mount.
  const [view, setView] = useState({ vw: 960, unitPx: 1.5 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const unitPx = Math.max(el.clientWidth / W, el.clientHeight / H); // "slice": the larger scale wins
      setView({ vw: Math.min(W, el.clientWidth / unitPx), unitPx });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const strips = useMemo(() => buildStrips(view.vw, view.unitPx), [view]);
  const tagScale = tagScaleFor(view.unitPx);
  const [active, setActive] = useState<number | null>(null);
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia("(hover: none)").matches), []);
  const fmt = (n: number) => n.toFixed(1);

  return (
    <div ref={ref} className="cropfield pointer-events-none absolute inset-0" onMouseLeave={() => setActive(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" role="group" aria-label={t("landing.field.label")}>
        {/* Sky, sun and the far tree line. */}
        <defs>
          <linearGradient id="cf-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--cf-sky1)" />
            <stop offset="1" stopColor="var(--cf-sky2)" />
          </linearGradient>
        </defs>
        <rect width={W} height={HY + 2} fill="url(#cf-sky)" />
        <circle cx={980} cy={150} r={44} fill="var(--cf-sun)" />
        <path d={`M0 ${HY - 34} C 160 ${HY - 70} 300 ${HY - 40} 460 ${HY - 52} S 800 ${HY - 80} 980 ${HY - 46} S 1150 ${HY - 60} ${W} ${HY - 40} V ${HY + 2} H 0 Z`} fill="var(--cf-hill)" />
        <g fill="var(--cf-trees)">
          {[60, 140, 230, 380, 520, 690, 840, 1010, 1120].map((x, i) => (
            <g key={x} transform={`translate(${x} ${HY - 6})`}>
              <rect x={-1.5} y={-10} width={3} height={10} fill="var(--cf-wood)" />
              <circle cy={-18 - (i % 3) * 3} r={11 + (i % 2) * 4} />
            </g>
          ))}
        </g>
        <rect y={HY} width={W} height={H - HY} fill="var(--cf-grass)" />

        {strips.map((s, i) => {
          const c = CROPS[i];
          const on = active === i;
          const name = t(`crops.${c.key}`);
          const likes = t("landing.field.likes", { min: fmt(c.ph[0]), max: fmt(c.ph[1]) });
          return (
            <g
              key={c.key}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={`${name}: ${likes}`}
              className={cn("cf-strip pointer-events-auto", on && "is-on")}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
            >
              <path d={s.path} fill={c.soil} />
              <path d={s.furrows} stroke={c.key === "paddy" ? "var(--cf-water2)" : "var(--cf-furrow)"} strokeWidth={2} fill="none" opacity={0.7} />
              <path className="cf-edge" d={s.path} />
              {s.plants.map((p, k) => (
                <g key={k} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.s.toFixed(3)})`}>
                  <g className="cf-crop" style={{ transitionDelay: `${(DEPTHS - Math.floor(k / 3)) * 35}ms` }} dangerouslySetInnerHTML={{ __html: DRAW[c.draw] }} />
                </g>
              ))}
            </g>
          );
        })}

        {active !== null && (
          <g className="cf-tag" transform={`translate(${strips[active].tag.x.toFixed(1)} ${strips[active].tag.y.toFixed(1)}) scale(${tagScale.toFixed(3)})`} aria-hidden="true">
            <rect x={-104} y={-30} width={208} height={60} rx={14} />
            <path d="M-9 30 L0 42 L9 30 Z" />
            <text className="cf-tag-name" textAnchor="middle" y={-4}>
              {t(`crops.${CROPS[active].key}`)}
            </text>
            <text className="cf-tag-ph" textAnchor="middle" y={18}>
              {t("landing.field.likes", { min: fmt(CROPS[active].ph[0]), max: fmt(CROPS[active].ph[1]) })}
            </text>
          </g>
        )}
      </svg>
      <p className="absolute bottom-3 left-1/2 w-max max-w-[calc(100%-24px)] -translate-x-1/2 rounded-2xl bg-black/55 px-3 py-1.5 text-center text-xs font-semibold text-white sm:text-sm" aria-live="polite">
        {active === null
          ? touch
            ? t("landing.field.hintTouch")
            : t("landing.field.hint")
          : t("landing.field.detail", { crop: t(`crops.${CROPS[active].key}`), min: fmt(CROPS[active].ph[0]), max: fmt(CROPS[active].ph[1]) })}
      </p>
    </div>
  );
}
