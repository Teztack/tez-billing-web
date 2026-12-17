import { cn } from "@/lib/cn";

/* A headline number: label, value, and one quiet line of context. The hero tile is larger. */

export function StatTile({ label, value, detail, isHero, className }: { label: string; value: string; detail?: string; isHero?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1 rounded-card border border-line bg-surface p-4 shadow-sm", className)}>
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className={cn("font-semibold tracking-tight text-fg tabular-nums", isHero ? "text-3xl" : "text-xl")}>{value}</dd>
      {detail ? <dd className="text-xs text-muted">{detail}</dd> : null}
    </div>
  );
}
