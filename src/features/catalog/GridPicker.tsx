"use client";

import { useState } from "react";
import type { AttributeDefinition } from "@/api/retail.types";

/*
  The variant grid: for each axis (size, color, fit…) pick values. Enum axes are
  toggle chips in the store's order (S < M < L); free-text axes (color) take a
  comma-separated list. Every combination becomes a variant.
*/

export type Grid = Record<string, string[]>;

function ChipAxis({ axis, chosen, onChange }: { axis: AttributeDefinition; chosen: string[]; onChange: (values: string[]) => void }) {
  const toggle = (value: string) =>
    onChange(chosen.includes(value) ? chosen.filter((v) => v !== value) : axis.options.filter((o) => o === value || chosen.includes(o)));
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-fg">{axis.label}</legend>
      <div className="flex flex-wrap gap-2">
        {axis.options.map((option) => {
          const isOn = chosen.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isOn}
              onClick={() => toggle(option)}
              className={[
                "min-h-8 rounded-full border px-3 text-sm shadow-sm",
                isOn ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-fg hover:bg-surface-raised",
              ].join(" ")}
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function TextAxis({ axis, onChange }: { axis: AttributeDefinition; onChange: (values: string[]) => void }) {
  const [text, setText] = useState("");
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium text-fg">{axis.label} (comma-separated)</span>
      <input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange([
            ...new Set(
              e.target.value
                .split(",")
                .map((v) => v.trim())
                .filter(Boolean),
            ),
          ]);
        }}
        placeholder="Navy, White, Maroon"
        className="min-h-11 rounded-card border border-line bg-surface px-3 text-fg"
      />
    </label>
  );
}

export const variantCount = (grid: Grid): number => {
  const sizes = Object.values(grid).filter((values) => values.length > 0);
  return sizes.length === 0 ? 0 : sizes.reduce((n, values) => n * values.length, 1);
};

export function GridPicker({ axes, grid, onChange }: { axes: AttributeDefinition[]; grid: Grid; onChange: (grid: Grid) => void }) {
  const set = (key: string, values: string[]) => onChange({ ...grid, [key]: values });
  return (
    <section aria-labelledby="grid-heading" className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 shadow-sm">
      <div>
        <h2 id="grid-heading" className="text-sm font-semibold text-fg">
          Sizes and colours · {variantCount(grid)} variants
        </h2>
        <p className="mt-0.5 text-xs text-muted">Every combination becomes a variant with its own SKU and barcode.</p>
      </div>
      {axes.map((axis) =>
        axis.type === "enum" ? (
          <ChipAxis key={axis.key} axis={axis} chosen={grid[axis.key] ?? []} onChange={(v) => set(axis.key, v)} />
        ) : (
          <TextAxis key={axis.key} axis={axis} onChange={(v) => set(axis.key, v)} />
        ),
      )}
    </section>
  );
}
