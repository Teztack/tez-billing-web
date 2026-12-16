"use client";

import { Button, ErrorState } from "@/components/ui";

/* Error boundary for every page: a message, the reference to quote, and a retry. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto max-w-xl p-8">
      <ErrorState message="Something went wrong while loading this page." requestId={error.digest} />
      <div className="mt-4">
        <Button onPress={reset}>Try again</Button>
      </div>
    </main>
  );
}
