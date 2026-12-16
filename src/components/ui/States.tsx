import type { ReactNode } from "react";

/*
  Loading / empty / error states, so every screen handles all three the same way.
  Screen readers hear the change (role=status / role=alert).
*/

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2 text-muted">
      <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-line border-t-accent" />
      <span>{label}…</span>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div role="status" className="rounded-card border border-dashed border-line p-8 text-center">
      <p className="font-medium text-fg">{title}</p>
      {children ? <div className="mt-2 text-muted">{children}</div> : null}
    </div>
  );
}

export function ErrorState({ message, requestId }: { message: string; requestId?: string }) {
  return (
    <div role="alert" className="rounded-card border border-danger p-4 text-danger">
      <p>{message}</p>
      {requestId ? <p className="mt-1 text-sm">Reference: {requestId}</p> : null}
    </div>
  );
}
