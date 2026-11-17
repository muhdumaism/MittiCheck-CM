"use client";

import en from "../../messages/en.json";
import hi from "../../messages/hi.json";

const MESSAGES: Record<string, typeof en> = { en, hi };

/** Last-resort boundary (replaces the root layout), so it reads messages directly instead of through next-intl. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const lang = typeof document !== "undefined" ? (document.cookie.match(/NEXT_LOCALE=(\w+)/)?.[1] ?? "en") : "en";
  const m = MESSAGES[lang] ?? en;
  return (
    <html lang={lang}>
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#FAF7F2", color: "#1F1B16", margin: 0 }}>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "48px 16px" }}>
          <h1 style={{ fontSize: 24, margin: 0 }}>{m.errors.title}</h1>
          <p style={{ color: "#5C544A" }}>{m.errors.body}</p>
          <button onClick={reset} style={{ height: 48, padding: "0 20px", borderRadius: 8, border: 0, background: "#2F5D3A", color: "#fff", fontWeight: 600, fontSize: 16 }}>
            {m.common.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
