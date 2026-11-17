import { getTranslations } from "next-intl/server";
import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

async function Region({ children, className }: { children: React.ReactNode; className?: string }) {
  const t = await getTranslations("common");
  return (
    <LoadingRegion label={t("loading")} className={className}>
      {children}
    </LoadingRegion>
  );
}

function CardSkel({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={`rounded-[10px] border border-border bg-surface p-4 sm:p-5 ${className ?? ""}`}>
      <Skeleton className="h-5 w-1/3" />
      <div className="mt-4 flex flex-col gap-2.5">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className={`h-4 ${i % 2 ? "w-2/3" : "w-full"}`} />
        ))}
      </div>
    </div>
  );
}

export function FarmerHomeSkeleton() {
  return (
    <Region className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-5 w-72" />
        </div>
        <Skeleton className="h-[52px] w-full rounded-[8px] sm:w-48" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <CardSkel lines={6} />
        <CardSkel lines={6} />
      </div>
      <CardSkel lines={3} />
    </Region>
  );
}

export function ListSkeleton({ rows = 4, tabs = false }: { rows?: number; tabs?: boolean }) {
  return (
    <Region className="flex flex-col gap-5">
      <Skeleton className="h-8 w-48" />
      {tabs && (
        <div className="flex gap-3 border-b border-border pb-3">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-24" />
        </div>
      )}
      {Array.from({ length: rows }).map((_, i) => (
        <CardSkel key={i} lines={3} />
      ))}
    </Region>
  );
}

export function ReportSkeleton() {
  return (
    <Region className="flex flex-col gap-6">
      <Skeleton className="h-5 w-28" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-5 w-1/2" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <Skeleton className="col-span-2 h-[52px] rounded-[8px] sm:w-48" />
        <Skeleton className="h-[52px] rounded-[8px] sm:w-32" />
        <Skeleton className="h-[52px] rounded-[8px] sm:w-32" />
      </div>
      <div className="overflow-hidden rounded-[10px] border border-border bg-surface">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border px-4 py-3 last:border-0">
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-5 w-14" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="hidden h-3 w-32 sm:block" />
          </div>
        ))}
      </div>
    </Region>
  );
}

export function WizardSkeleton() {
  return (
    <Region className="flex flex-col gap-5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-72" />
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-1.5" />
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[72px] rounded-[10px]" />
        ))}
      </div>
    </Region>
  );
}

export function TableSkeleton({ cols = 6, rows = 10 }: { cols?: number; rows?: number }) {
  return (
    <Region className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Skeleton className="h-16 w-full rounded-[10px]" />
      <div className="overflow-hidden rounded-[10px] border border-border bg-surface">
        <div className="flex gap-4 border-b border-border bg-sunken px-3 py-3">
          {Array.from({ length: cols }).map((_, i) => (
            <Skeleton key={i} className="h-3 flex-1" />
          ))}
        </div>
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex gap-4 border-b border-border px-3 py-3.5 last:border-0">
            {Array.from({ length: cols }).map((_, i) => (
              <Skeleton key={i} className={`h-4 flex-1 ${i === 0 ? "max-w-24" : ""}`} />
            ))}
          </div>
        ))}
      </div>
    </Region>
  );
}

export function DashboardSkeleton() {
  return (
    <Region className="flex flex-col gap-6">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-[10px]" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Skeleton className="h-72 rounded-[10px]" />
        <Skeleton className="h-72 rounded-[10px]" />
      </div>
    </Region>
  );
}

export function FormSkeleton() {
  return (
    <Region className="flex max-w-3xl flex-col gap-5">
      <Skeleton className="h-8 w-56" />
      <CardSkel lines={5} />
      <CardSkel lines={4} />
    </Region>
  );
}
