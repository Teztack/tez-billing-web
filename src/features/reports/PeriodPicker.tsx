"use client";

import { Segmented, TextInput } from "@/components/ui";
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
      <Segmented label="Period" options={PRESETS} value={preset === "custom" ? null : preset} onChange={onPreset} />
      <TextInput className="w-40" label="From" type="date" value={range.from} onChange={(from) => from && onCustom({ ...range, from })} />
      <TextInput className="w-40" label="To" type="date" value={range.to} onChange={(to) => to && onCustom({ ...range, to })} />
    </div>
  );
}
