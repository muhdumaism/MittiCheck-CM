"use client";

import { ErrorView } from "@/components/error-view";

export default function FarmerError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView error={error} reset={reset} home="/app" />;
}
