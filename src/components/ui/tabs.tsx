"use client";

import * as T from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";

export const Tabs = T.Root;
export const TabsContent = T.Content;

export function TabsList({ className, ...props }: T.TabsListProps) {
  return <T.List className={cn("no-scrollbar flex gap-1 overflow-x-auto border-b border-border", className)} {...props} />;
}

export function TabsTrigger({ className, ...props }: T.TabsTriggerProps) {
  return (
    <T.Trigger
      className={cn(
        "relative -mb-px inline-flex h-12 shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-semibold text-ink-2 transition-colors duration-150 hover:text-ink data-[state=active]:border-primary data-[state=active]:text-primary-ink",
        className,
      )}
      {...props}
    />
  );
}
