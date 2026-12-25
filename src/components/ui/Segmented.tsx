"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { cx } from "./cx";

/*
  A small set of mutually exclusive views or filters (period presets, "by style / size"), as pressed buttons in
  one well; the raised piece slides to the one picked. Use a Select when there are more than about five options.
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
  const group = useId();
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-0.5 rounded-control bg-surface-sunken p-1">
      {options.map((o) => {
        const isOn = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={isOn}
            onClick={() => onChange(o.value)}
            className={cx(
              "relative rounded-control font-medium transition-colors duration-150",
              size === "sm" ? "min-h-8 px-2.5 text-xs" : "min-h-9 px-3 text-sm",
              isOn ? "text-fg" : "text-muted hover:text-fg",
            )}
          >
            {isOn ? (
              <motion.span
                aria-hidden
                layoutId={`seg-${group}`}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="absolute inset-0 rounded-control bg-surface-raised shadow-card"
              />
            ) : null}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
