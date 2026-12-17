"use client";

import type { AttributeDefinition } from "@/api/retail.types";
import { inputClass } from "@/components/ui/TextInput";

/* Style-level attributes (brand, category, season…) from the store's definitions: lists for enums, text otherwise. */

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
      <legend className="sr-only">Details</legend>
      {definitions.map((d) => (
        <label key={d.key} className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">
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
