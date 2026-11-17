"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * The trend chart pulls in Recharts (~100 KB of JS). Load it after the page is interactive so the
 * report's results show and respond sooner on low-end phones. The placeholder has the chart's size, so nothing jumps.
 */
export const TrendChartLazy = dynamic(() => import("./trend-chart").then((m) => m.TrendChart), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col gap-4" aria-hidden>
      <div className="flex gap-1.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-11 w-12 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-56 w-full rounded-[8px]" />
      <Skeleton className="h-10 w-48" />
    </div>
  ),
});
