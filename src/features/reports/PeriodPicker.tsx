"use client";

import { inputClass } from "@/components/ui/TextInput";
import { cn } from "@/lib/cn";
import { PRESETS, type Preset, type Range } from "@/lib/report-dates";

/* The period, in one row above the charts: presets as a segmented control, or two dates. */

interface PeriodPickerProps {
  preset: Preset | "custom";
  range: Range;
  onPreset: (preset: Preset) => void;
  onCustom: (range: Range) => void;
}

export function PeriodPicker({ preset, range, onPreset, onCustom }: PeriodPickerProps) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div role="group" aria-label="Period" className="inline-flex flex-wrap rounded-lg border border-line bg-surface p-0.5 shadow-sm">
        {PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            aria-pressed={preset === p.value}
            onClick={() => onPreset(p.value)}
            className={cn("rounded-md px-3 py-1.5 text-sm", preset === p.value ? "bg-accent text-accent-fg" : "text-muted hover:text-fg")}
          >
            {p.label}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-muted">From</span>
        <input
          type="date"
          value={range.from}
          max={range.to}
          onChange={(e) => e.target.value && onCustom({ ...range, from: e.target.value })}
          className={`${inputClass} w-40`}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-muted">To</span>
        <input
          type="date"
          value={range.to}
          min={range.from}
          onChange={(e) => e.target.value && onCustom({ ...range, to: e.target.value })}
          className={`${inputClass} w-40`}
        />
      </label>
    </div>
  );
}
