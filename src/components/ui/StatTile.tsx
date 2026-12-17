import type { Icon } from "@/assets/icons";
import { cx } from "./cx";

/* A headline number: label, value, and one quiet line of context; `icon` adds the icon tile. The hero tile is larger. */
export function StatTile({
  label,
  value,
  detail,
  icon: IconComponent,
  isHero,
  className,
}: {
  label: string;
  value: string;
  detail?: string;
  icon?: Icon;
  isHero?: boolean;
  className?: string;
}) {
  return (
    <div className={cx("flex items-start gap-3 rounded-card border border-line bg-surface-raised p-4 shadow-card", className)}>
      {IconComponent ? (
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-control bg-accent-soft text-accent">
          <IconComponent className="size-5" />
        </span>
      ) : null}
      <dl className="flex min-w-0 flex-col gap-0.5">
        <dt className="text-xs font-medium text-subtle">{label}</dt>
        <dd className={cx("font-semibold text-fg tabular-nums", isHero ? "text-3xl" : "text-xl")}>{value}</dd>
        {detail ? <dd className="truncate text-xs text-muted">{detail}</dd> : null}
      </dl>
    </div>
  );
}
