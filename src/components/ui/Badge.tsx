import type { ReactNode } from "react";
import { cx } from "./cx";

/* A short status label. Pick the tone from the meaning (see statusTone), never for decoration. */

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-sunken text-muted",
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

export function Badge({ children, tone = "neutral", hasDot }: { children: ReactNode; tone?: BadgeTone; hasDot?: boolean }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", TONES[tone])}>
      {hasDot ? <span aria-hidden className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

const STATUS_TONES: Record<string, BadgeTone> = {
  active: "success",
  up: "success",
  solved: "success",
  open: "accent",
  info: "accent",
  waiting: "warning",
  warning: "warning",
  suspended: "warning",
  down: "danger",
  critical: "danger",
  disabled: "neutral",
  closed: "neutral",
};

/** The usual tone for a status word ("active" → success, "suspended" → warning …); unknown words are neutral. */
export const statusTone = (status: string): BadgeTone => STATUS_TONES[status] ?? "neutral";

/** A status word as a dotted badge with its usual tone, capitalised. */
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const text = label ?? status;
  return (
    <Badge tone={statusTone(status)} hasDot>
      {text.charAt(0).toUpperCase() + text.slice(1)}
    </Badge>
  );
}
