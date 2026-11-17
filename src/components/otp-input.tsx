"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * 6 separate boxes: numeric keypad, auto-advance, backspace to previous,
 * paste of the whole code into any box, and SMS autofill
 * (autocomplete="one-time-code" + the WebOTP API on Android Chrome).
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  invalid,
  disabled,
  labelledBy,
  boxLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  labelledBy: string;
  boxLabel: (i: number) => string;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  // `value` is a 6-character string; a space marks an empty box so positions never shift.
  const toDigits = (v: string) => Array.from({ length: 6 }, (_, i) => (v[i] && v[i] !== " " ? v[i] : ""));
  const digits = toDigits(value);
  const join = (xs: string[]) => xs.map((d) => d || " ").join("");
  // Latest value, updated synchronously, so fast typing doesn't read a stale render.
  const latest = useRef(value);
  latest.current = value;
  const emit = (v: string) => {
    latest.current = v;
    onChange(v);
  };

  const setAt = (start: number, input: string) => {
    const clean = input.replace(/\D/g, "");
    if (!clean) return;
    // A full code pasted or autofilled anywhere replaces everything.
    const from = clean.length >= 6 ? 0 : start;
    const next = toDigits(latest.current);
    for (let i = 0; i < clean.length && from + i < 6; i++) next[from + i] = clean[i];
    const joined = join(next);
    emit(joined);
    refs.current[Math.min(from + clean.length, 5)]?.focus();
    if (/^\d{6}$/.test(joined)) onComplete?.(joined);
  };

  useEffect(() => {
    refs.current[0]?.focus();
    // WebOTP: lets Android Chrome fill the code from the SMS automatically.
    if (typeof window === "undefined" || !("OTPCredential" in window)) return;
    const ac = new AbortController();
    (navigator.credentials as unknown as { get(o: unknown): Promise<{ code?: string } | null> })
      .get({ otp: { transport: ["sms"] }, signal: ac.signal })
      .then((cred) => {
        if (cred?.code) {
          onChange(cred.code);
          onComplete?.(cred.code);
        }
      })
      .catch(() => undefined);
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div role="group" aria-labelledby={labelledBy} className="flex gap-2 sm:gap-3">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={6}
          aria-label={boxLabel(i + 1)}
          aria-invalid={invalid || undefined}
          className={cn(
            "tnum h-14 w-full min-w-0 max-w-14 rounded-[8px] border border-border-strong bg-surface text-center text-xl font-bold text-ink transition-colors duration-150 focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary/30",
            invalid && "border-low",
          )}
          onChange={(e) => {
            const v = e.target.value;
            if (v.length > 1) setAt(i, v);
            else if (v === "") {
              const next = toDigits(latest.current);
              next[i] = "";
              emit(join(next));
            } else setAt(i, v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !toDigits(latest.current)[i] && i > 0) {
              const next = toDigits(latest.current);
              next[i - 1] = "";
              emit(join(next));
              refs.current[i - 1]?.focus();
              e.preventDefault();
            } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            else if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            setAt(i, e.clipboardData.getData("text"));
          }}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}
