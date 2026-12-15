/**
 * Landing hero background: a photograph of a freshly ploughed field (AI-generated, ElevenLabs Seedream 5 Pro),
 * with a shade at the top so the headline reads over the sky.
 */
export function CropField() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element -- static hero photo with its own srcset */}
      <img
        src="/hero/soil-1920.webp"
        srcSet="/hero/soil-960.webp 960w, /hero/soil-1920.webp 1920w"
        sizes="100vw"
        alt=""
        fetchPriority="high"
        className="pf-img absolute inset-0 h-full w-full"
      />
      <div className="pf-shade absolute inset-0" />
    </div>
  );
}
