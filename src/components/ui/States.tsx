import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Inbox, Loader2, type Icon } from "@/assets/icons";
import { cx } from "./cx";

/*
  Loading / empty / error / done states, so every screen handles them the same way.
  Screen readers hear the change (role=status / role=alert).
*/

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2 py-6 text-sm text-muted">
      <Loader2 aria-hidden className="size-4 animate-spin text-accent" />
      <span>{label}…</span>
    </div>
  );
}

/** Placeholder blocks while content loads (decorative: pair with a Spinner or aria-busy on the region). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("animate-pulse rounded-control bg-surface-sunken", className)} />;
}

/** Nothing to show yet: say why, and offer the next step (`action`) when there is one. */
export function EmptyState({ title, icon: IconComponent = Inbox, action, children }: { title: string; icon?: Icon; action?: ReactNode; children?: ReactNode }) {
  return (
    <div role="status" className="flex flex-col items-center rounded-card border border-dashed border-line-strong bg-surface-raised px-6 py-12 text-center">
      <span className="mb-4 grid size-11 place-items-center rounded-full bg-surface-sunken text-muted">
        <IconComponent aria-hidden className="size-5" />
      </span>
      <p className="font-medium text-fg">{title}</p>
      {children ? <div className="mt-1 max-w-sm text-sm text-muted">{children}</div> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, requestId }: { message: string; requestId?: string }) {
  return (
    <div role="alert" className="flex gap-3 rounded-card border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
      <CircleAlert aria-hidden className="mt-0.5 size-4" />
      <div>
        <p className="font-medium">{message}</p>
        {requestId ? <p className="mt-1 font-mono text-xs opacity-80">Reference: {requestId}</p> : null}
      </div>
    </div>
  );
}

/** A success message after an action ("Saved.", "Sent."). */
export function SuccessNotice({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="flex gap-3 rounded-card border border-success/30 bg-success-soft p-4 text-sm text-success">
      <CircleCheck aria-hidden className="mt-0.5 size-4" />
      <div className="font-medium">{children}</div>
    </div>
  );
}
