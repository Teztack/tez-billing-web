"use client";

import { RotateCcw, TriangleAlert } from "@/assets/icons";
import { Button } from "@/components/ui";

/* Error boundary for every page: a message, the reference to quote, and a retry. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-danger-soft text-danger">
        <TriangleAlert aria-hidden className="size-6" />
      </span>
      <div role="alert">
        <h1 className="mt-5 text-2xl font-semibold text-fg">Something went wrong while loading this page.</h1>
        <p className="mt-2 text-muted">Try again. If it keeps happening, contact support and quote the reference.</p>
        {error.digest ? <p className="mt-4 font-mono text-xs text-subtle">Reference: {error.digest}</p> : null}
      </div>
      <Button icon={RotateCcw} onPress={reset} className="mt-8">
        Try again
      </Button>
    </main>
  );
}
