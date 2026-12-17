"use client";

import { useState } from "react";
import type { LookupItem } from "@/api/retail.types";
import { DeleteIcon } from "@/assets/icons";
import { Button, cx, inputClass, Table, TableCell, TableRow } from "@/components/ui";
import { axesText } from "@/lib/retail";

/*
  Items picked by scanning or searching, each with a quantity — shared by adjusting and counting stock.
  Scanning the same item again adds one, so a stack of pieces can simply be scanned.
*/

export interface ScannedLine {
  variantId: string;
  name: string;
  sku: string;
  qty: string;
}

const QTY = /^-?\d*$/;

export function useScannedLines() {
  const [lines, setLines] = useState<ScannedLine[]>([]);
  return {
    lines,
    add: (item: LookupItem) =>
      setLines((ls) => {
        const found = ls.find((l) => l.variantId === item.id);
        if (found) return ls.map((l) => (l === found ? { ...l, qty: String((Number(l.qty) || 0) + 1) } : l));
        return [...ls, { variantId: item.id, name: `${item.styleName} ${axesText(item.axes)}`.trim(), sku: item.sku, qty: "1" }];
      }),
    setQty: (variantId: string, qty: string) => setLines((ls) => ls.map((l) => (l.variantId === variantId ? { ...l, qty } : l))),
    remove: (variantId: string) => setLines((ls) => ls.filter((l) => l.variantId !== variantId)),
    clear: () => setLines([]),
  };
}

export function ScannedItems(props: {
  lines: ScannedLine[];
  qtyLabel: string;
  onQty: (variantId: string, qty: string) => void;
  onRemove: (variantId: string) => void;
}) {
  const columns = [{ label: "Item" }, { label: "SKU" }, { label: props.qtyLabel, isNumeric: true }, { label: "Remove", isLabelHidden: true }];
  return (
    <Table caption="Items" columns={columns} isBare>
      {props.lines.map((l) => (
        <TableRow key={l.variantId}>
          <TableCell className="font-medium">{l.name}</TableCell>
          <TableCell isMuted>{l.sku}</TableCell>
          <TableCell isNumeric className="py-2">
            <label>
              <span className="sr-only">
                {props.qtyLabel} for {l.name}
              </span>
              <input
                value={l.qty}
                onChange={(e) => QTY.test(e.target.value) && props.onQty(l.variantId, e.target.value)}
                inputMode="numeric"
                className={cx(inputClass, "min-h-9 w-24 px-2 text-right tabular-nums")}
              />
            </label>
          </TableCell>
          <TableCell className="py-2">
            <Button variant="ghost" size="sm" icon={DeleteIcon} label={`Remove ${l.name}`} onPress={() => props.onRemove(l.variantId)}>
              Remove
            </Button>
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
