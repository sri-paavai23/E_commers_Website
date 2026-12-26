"use client";

import { ErrorFallback } from "@/components/shared/ErrorFallback";

export default function AdminDashboardErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorFallback
      error={error}
      reset={reset}
      title="Admin View Error"
      description="Unable to load this admin section. Your session is preserved—try refreshing."
      homeHref="/admin"
      homeLabel="Back to Dashboard"
    />
  );
}
