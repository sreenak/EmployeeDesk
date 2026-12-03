"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ErrorState, PageHeader } from "@/components/ui/layout";

/**
 * Shown when a page fails while rendering, instead of Next.js's bare
 * "Application error" screen. Trying again drops cached API data first, in
 * case the page received a response it doesn't understand.
 */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const queryClient = useQueryClient();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <PageHeader title="This page couldn't be shown" lede="Something went wrong while showing this page. Your data is safe." />
      <ErrorState
        error={error}
        onRetry={() => {
          queryClient.clear();
          reset();
        }}
      />
    </>
  );
}
