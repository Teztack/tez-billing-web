"use client";

import type { AttributeDefinition } from "@/api/retail.types";
import { Combobox, TextInput } from "@/components/ui";

/*
  Style-level attributes (brand, category, season…) from the store's definitions: a searchable dropdown for lists,
  a text box otherwise.
*/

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
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="sr-only">Details</legend>
      {definitions.map((d) => {
        const label = `${d.label}${d.isRequired ? " *" : ""}`;
        return d.type === "enum" ? (
          <Combobox
            key={d.key}
            label={label}
            value={values[d.key] ?? ""}
            options={d.options.map((o) => ({ value: o, label: o }))}
            onChange={(v) => onChange(d.key, v)}
            isRequired={d.isRequired}
          />
        ) : (
          <TextInput key={d.key} label={label} value={values[d.key] ?? ""} onChange={(v) => onChange(d.key, v)} isRequired={d.isRequired} />
        );
      })}
    </fieldset>
  );
}
