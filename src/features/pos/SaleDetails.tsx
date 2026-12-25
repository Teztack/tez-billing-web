"use client";

import { Combobox, TextArea } from "@/components/ui";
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
      <Combobox
        label="Salesperson"
        value={props.salespersonUserId ?? ""}
        options={[{ value: "", label: "The cashier" }, ...(staff.data ?? []).map((s) => ({ value: s.userId, label: s.name }))]}
        onChange={(v) => props.onSalesperson(v || undefined)}
        hint="For sales reports by person"
      />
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
