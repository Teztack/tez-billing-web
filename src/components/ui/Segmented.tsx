"use client";

import { cx } from "./cx";

/*
  A small set of mutually exclusive views or filters (period presets, "by style / size"), as pressed buttons in
  one well. Use a Select when there are more than about five options.
*/
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  size = "md",
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T | null;
  onChange: (value: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-0.5 rounded-control bg-surface-sunken p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "rounded-control font-medium transition-colors duration-150",
            size === "sm" ? "min-h-8 px-2.5 text-xs" : "min-h-9 px-3 text-sm",
            value === o.value ? "bg-surface-raised text-fg shadow-card" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
