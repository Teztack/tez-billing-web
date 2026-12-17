"use client";

import { DeleteIcon } from "@/assets/icons";
import { Button, cx, inputClass, Table, TableCell, TableRow } from "@/components/ui";
import { formatInr } from "@/lib/retail";
import { RATES, type EntryLine } from "./purchase-entry-state";

/* The items on a supplier's bill: quantity, cost before GST, GST rate and (optionally) a new selling price. */

const COLUMNS = [
  { label: "Item" },
  { label: "Qty", isNumeric: true },
  { label: "Cost / piece (₹, before GST)", isNumeric: true },
  { label: "GST" },
  { label: "New selling price (₹)", isNumeric: true },
  { label: "Remove", isLabelHidden: true },
];

const cellInput = cx(inputClass, "min-h-9 px-2 text-right tabular-nums");

function NumberCell(props: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; width: string }) {
  return (
    <label>
      <span className="sr-only">{props.label}</span>
      <input
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        inputMode="decimal"
        placeholder={props.placeholder}
        className={cx(cellInput, props.width)}
      />
    </label>
  );
}

function LineRow({ line, onChange, onRemove }: { line: EntryLine; onChange: (patch: Partial<EntryLine>) => void; onRemove: () => void }) {
  const label = `${line.name} ${line.variant}`.trim();
  return (
    <TableRow>
      <TableCell>
        <span className="font-medium text-fg">{line.name}</span> <span className="text-muted">{line.variant}</span>
        <span className="block text-xs text-subtle">{line.sku}</span>
      </TableCell>
      <TableCell isNumeric className="py-2">
        <NumberCell label={`Quantity of ${label}`} value={line.qty} onChange={(qty) => onChange({ qty })} width="w-20" />
      </TableCell>
      <TableCell isNumeric className="py-2">
        <NumberCell label={`Cost per piece of ${label}`} value={line.cost} onChange={(cost) => onChange({ cost })} placeholder="0.00" width="w-28" />
      </TableCell>
      <TableCell className="py-2">
        <label>
          <span className="sr-only">GST rate for {label}</span>
          <select value={line.rate} onChange={(e) => onChange({ rate: e.target.value })} className={cx(inputClass, "min-h-9 w-24 px-2")}>
            {RATES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </TableCell>
      <TableCell isNumeric className="py-2">
        <NumberCell
          label={`New selling price of ${label}`}
          value={line.price}
          onChange={(price) => onChange({ price })}
          placeholder={formatInr(line.currentPriceMinor)}
          width="w-28"
        />
      </TableCell>
      <TableCell className="py-2">
        <Button variant="ghost" size="sm" icon={DeleteIcon} label={`Remove ${label}`} onPress={onRemove}>
          Remove
        </Button>
      </TableCell>
    </TableRow>
  );
}

export function PurchaseLinesTable(props: {
  lines: EntryLine[];
  onChange: (index: number, patch: Partial<EntryLine>) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <Table caption="Items on the bill" columns={COLUMNS} isBare>
      {props.lines.map((line, i) => (
        <LineRow key={line.variantId} line={line} onChange={(patch) => props.onChange(i, patch)} onRemove={() => props.onRemove(i)} />
      ))}
    </Table>
  );
}
