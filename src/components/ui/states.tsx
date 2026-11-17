import * as React from "react";
import Link from "next/link";
import { AlertTriangle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  action?: { label: string; href: string } | React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-start gap-3 rounded-[10px] border border-dashed border-border-strong bg-surface px-5 py-8 sm:px-8", className)}>
      <span className="inline-flex size-11 items-center justify-center rounded-full bg-sunken text-ink-2">
        <Icon className="size-5" aria-hidden />
      </span>
      <div>
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        {body && <p className="mt-1 max-w-prose text-sm text-ink-2">{body}</p>}
      </div>
      {action && typeof action === "object" && "href" in action ? (
        <Link href={action.href} className={buttonVariants({ variant: "primary" })}>
          {action.label}
        </Link>
      ) : (
        (action as React.ReactNode)
      )}
    </div>
  );
}

export function ErrorBox({ title, body, children, className }: { title: string; body?: string; children?: React.ReactNode; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-col items-start gap-3 rounded-[10px] border border-low/30 bg-low-bg px-5 py-6", className)}>
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-low" aria-hidden />
        <div>
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {body && <p className="mt-1 text-sm text-ink-2">{body}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

export function PageHeader({ title, description, actions, className }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="text-xl font-bold text-ink sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-sm text-ink-2 sm:text-base">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
