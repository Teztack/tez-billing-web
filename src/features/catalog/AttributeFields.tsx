"use client";

import type { AttributeDefinition } from "@/api/retail.types";

/* Style-level attributes (brand, category, season…) from the store's definitions: lists for enums, text otherwise. */

const inputClass = "min-h-11 rounded-card border border-line bg-surface px-3 text-fg";

export function AttributeFields({
  definitions,
  values,
  onChange,
}: {
  definitions: AttributeDefinition[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="mb-1 font-medium text-fg">Details</legend>
      {definitions.map((d) => (
        <label key={d.key} className="flex flex-col gap-1">
          <span className="text-sm font-medium text-fg">
            {d.label}
            {d.isRequired ? " *" : ""}
          </span>
          {d.type === "enum" ? (
            <select value={values[d.key] ?? ""} onChange={(e) => onChange(d.key, e.target.value)} required={d.isRequired} className={inputClass}>
              <option value="">—</option>
              {d.options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ) : (
            <input value={values[d.key] ?? ""} onChange={(e) => onChange(d.key, e.target.value)} required={d.isRequired} className={inputClass} />
          )}
        </label>
      ))}
    </fieldset>
  );
}
