"use client";

import { Select, TextArea } from "@/components/ui";
import { useStaff } from "@/hooks/use-customers";

/* Who made the sale (when it was not the cashier) and a note printed on the invoice. */

export function SaleDetails(props: {
  slug: string;
  salespersonUserId?: string;
  notes: string;
  onSalesperson: (userId?: string) => void;
  onNotes: (notes: string) => void;
}) {
  const staff = useStaff(props.slug);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Select
        label="Salesperson"
        value={props.salespersonUserId ?? ""}
        onChange={(v) => props.onSalesperson(v || undefined)}
        hint="For sales reports by person"
      >
        <option value="">The cashier</option>
        {(staff.data ?? []).map((s) => (
          <option key={s.userId} value={s.userId}>
            {s.name}
          </option>
        ))}
      </Select>
      <TextArea
        label="Note on the invoice"
        rows={2}
        maxLength={500}
        value={props.notes}
        onChange={props.onNotes}
        placeholder="e.g. Alteration ready on Friday"
      />
    </div>
  );
}
