import * as React from "react";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: React.ReactNode;
  htmlFor: string;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  optional?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Label + control + hint/error. Pass aria-describedby={`${id}-desc`} to the control. */
export function Field({ label, htmlFor, hint, error, optional, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">
        {label}
        {optional && <span className="ml-1.5 font-normal text-ink-3">{optional}</span>}
      </label>
      {children}
      {(error || hint) && (
        <p id={`${htmlFor}-desc`} className={cn("text-sm", error ? "font-medium text-low" : "text-ink-2")} role={error ? "alert" : undefined}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
