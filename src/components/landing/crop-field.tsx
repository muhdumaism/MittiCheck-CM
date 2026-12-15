"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * Landing hero: a photograph of a ploughed field, divided into strips. Hovering, tapping or focusing
 * a strip makes its crop photo rise out of the soil inside that strip, aligned with the scene, and
 * shows the soil pH the crop prefers (SOIL CARE Dataset E: ICAR / TNAU guidance).
 * Photos: AI-generated (ElevenLabs, Seedream 5 Pro), stored in /public/hero as WebP at two widths.
 */
const CROPS = [
  { key: "groundnut", ph: [6.0, 7.0] },
  { key: "wheat", ph: [6.0, 7.5] },
  { key: "sugarcane", ph: [6.5, 7.5] },
  { key: "paddy", ph: [5.5, 6.5] },
  { key: "cotton", ph: [6.0, 8.0] },
  { key: "maize", ph: [5.5, 7.5] },
  { key: "tomato", ph: [6.0, 7.0] },
] as const;

const N = CROPS.length;
/** Share of the hero height (from the bottom) that is field, below the photos' horizon. */
const FIELD = 0.5;
const srcSet = (name: string) => `/hero/${name}-960.webp 960w, /hero/${name}-1920.webp 1920w`;

export function CropField() {
  const t = useTranslations();
  const [active, setActive] = useState<number | null>(null);
  const [touch, setTouch] = useState(false);
  const [cropsReady, setCropsReady] = useState(false);
  useEffect(() => {
    setTouch(window.matchMedia("(hover: none)").matches);
    // Load the seven crop photos after the first paint, so the soil photo (the page's main image) comes first.
    const id = window.setTimeout(() => setCropsReady(true), 300);
    return () => window.clearTimeout(id);
  }, []);
  const fmt = (n: number) => n.toFixed(1);
  const crop = active === null ? null : CROPS[active];

  return (
    <div className="photo-field absolute inset-0 overflow-hidden" onMouseLeave={() => setActive(null)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static hero photo with its own srcset */}
      <img src="/hero/soil-1920.webp" srcSet={srcSet("soil")} sizes="100vw" alt="" fetchPriority="high" className="pf-img absolute inset-0 h-full w-full" />
      {/* Shade at the top so the headline reads over the sky. */}
      <div aria-hidden className="pf-shade absolute inset-0" />

      <div role="group" aria-label={t("landing.field.label")} className="absolute inset-x-0 bottom-0 flex" style={{ height: `${FIELD * 100}%` }}>
        {CROPS.map((c, i) => {
          const on = active === i;
          const name = t(`crops.${c.key}`);
          return (
            <button
              key={c.key}
              type="button"
              aria-pressed={on}
              aria-label={`${name}: ${t("landing.field.likes", { min: fmt(c.ph[0]), max: fmt(c.ph[1]) })}`}
              className={cn("pf-strip relative h-full flex-1 overflow-hidden", on && "is-on")}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
            >
              {cropsReady && (
                /* The crop photo spans the whole hero; this strip shows only its own slice, so slices line up. */
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/hero/${c.key}-1920.webp`}
                  srcSet={srcSet(c.key)}
                  sizes="100vw"
                  alt=""
                  decoding="async"
                  className="pf-crop pf-img absolute bottom-0 max-w-none"
                  style={{ width: `${N * 100}%`, height: `${100 / FIELD}%`, left: `${-i * 100}%` }}
                />
              )}
            </button>
          );
        })}
      </div>

      {crop && active !== null && (
        <div
          aria-hidden
          className="pf-tag pointer-events-none absolute -translate-x-1/2 rounded-2xl bg-surface px-4 py-2.5 text-center shadow-[0_14px_34px_-12px_rgb(0_0_0/.55)]"
          style={{ left: `${Math.min(86, Math.max(14, ((active + 0.5) / N) * 100))}%`, bottom: `calc(${FIELD * 100}% - 78px)` }}
        >
          <p className="whitespace-nowrap text-lg font-bold leading-tight text-ink">{t(`crops.${crop.key}`)}</p>
          <p className="whitespace-nowrap text-sm font-semibold text-primary-ink">{t("landing.field.likes", { min: fmt(crop.ph[0]), max: fmt(crop.ph[1]) })}</p>
        </div>
      )}

      <p className="pointer-events-none absolute bottom-3 left-1/2 w-max max-w-[calc(100%-24px)] -translate-x-1/2 rounded-2xl bg-black/60 px-3 py-1.5 text-center text-xs font-semibold text-white sm:text-sm" aria-live="polite">
        {crop
          ? t("landing.field.detail", { crop: t(`crops.${crop.key}`), min: fmt(crop.ph[0]), max: fmt(crop.ph[1]) })
          : touch
            ? t("landing.field.hintTouch")
            : t("landing.field.hint")}
      </p>
    </div>
  );
}
