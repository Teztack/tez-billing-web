"use client";

import { useEffect, useState } from "react";
import { getPurchase } from "@/api/admin/purchases.api";
import { searchItems } from "@/api/account/billing.api";
import type { LookupItem } from "@/api/retail.types";
import { PrintIcon } from "@/assets/icons";
import { Barcode, Button, Card, cx, ErrorState, inputClass, PageHeader, Table, TableCell, TableRow } from "@/components/ui";
import { ItemSearch } from "@/features/shared/ItemSearch";
import { axesText, formatInr } from "@/lib/retail";

/*
  Price labels: pick items (scan, search, or straight from a purchase), say how many of each, and print.
  Each label is 50 × 25 mm: name and size/colour, barcode, MRP and selling price — the common roll size
  for label printers; on A4 they flow in rows.
*/

interface LabelLine {
  item: LookupItem;
  copies: string;
}

const MAX_COPIES = 500;
const DIGITS = /^\d*$/;
const COLUMNS = [{ label: "Item" }, { label: "Barcode" }, { label: "Labels", isNumeric: true }];

/** The catalog item with exactly this SKU (search also matches names, so pick the exact one). */
async function itemBySku(slug: string, sku: string): Promise<LookupItem | undefined> {
  return (await searchItems(slug, sku)).find((i) => i.sku === sku);
}

/** Prefill from ?sku= (one item) or ?purchase= (every line, as many labels as pieces still in). */
async function prefill(slug: string, source: { sku?: string; purchaseId?: string }): Promise<LabelLine[]> {
  if (source.sku) {
    const item = await itemBySku(slug, source.sku);
    return item ? [{ item, copies: "1" }] : [];
  }
  if (!source.purchaseId) return [];
  const purchase = await getPurchase(slug, source.purchaseId);
  const found = await Promise.all(purchase.lines.map(async (l) => ({ item: await itemBySku(slug, l.sku), copies: String(l.qty - l.returnedQty) })));
  return found.filter((f): f is LabelLine => f.item !== undefined && f.copies !== "0");
}

function Label({ item }: { item: LookupItem }) {
  return (
    <div className="flex h-[25mm] w-[50mm] break-inside-avoid flex-col justify-between overflow-hidden border border-line bg-surface p-[1.5mm] text-[7pt] leading-tight text-fg print:border-0">
      <div className="truncate font-semibold">
        {item.styleName} <span className="font-normal">{axesText(item.axes)}</span>
      </div>
      <Barcode value={item.barcode} className="h-[9mm] w-full" />
      <div className="text-center font-mono text-[6pt]">{item.barcode}</div>
      <div className="flex items-baseline justify-between">
        <span>MRP {formatInr(item.mrpMinor)}</span>
        <span className="text-[9pt] font-bold">{formatInr(item.priceMinor)}</span>
      </div>
    </div>
  );
}

function Picker({ lines, onCopies }: { lines: LabelLine[]; onCopies: (id: string, copies: string) => void }) {
  return (
    <Table caption="Labels to print" columns={COLUMNS} isBare>
      {lines.map(({ item, copies }) => (
        <TableRow key={item.id}>
          <TableCell className="font-medium">
            {item.styleName} <span className="text-muted">{axesText(item.axes)}</span>
          </TableCell>
          <TableCell isMuted className="font-mono text-xs">
            {item.barcode}
          </TableCell>
          <TableCell isNumeric className="py-2">
            <label>
              <span className="sr-only">Labels for {item.styleName}</span>
              <input
                value={copies}
                onChange={(e) => DIGITS.test(e.target.value) && onCopies(item.id, e.target.value)}
                inputMode="numeric"
                className={cx(inputClass, "min-h-9 w-20 px-2 text-right tabular-nums")}
              />
            </label>
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

function useLabelLines(slug: string, source: { sku?: string; purchaseId?: string }) {
  const [lines, setLines] = useState<LabelLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    prefill(slug, source)
      .then(setLines)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load the items"));
    // Load once for the page's own query
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const add = (item: LookupItem) =>
    setLines((ls) =>
      ls.some((l) => l.item.id === item.id)
        ? ls.map((l) => (l.item.id === item.id ? { ...l, copies: String(Number(l.copies) + 1) } : l))
        : [...ls, { item, copies: "1" }],
    );
  const setCopies = (id: string, copies: string) => setLines((ls) => ls.map((l) => (l.item.id === id ? { ...l, copies } : l)));
  return { lines, error, add, setCopies };
}

export function LabelSheet({ slug, sku, purchaseId }: { slug: string; sku?: string; purchaseId?: string }) {
  const { lines, error, add, setCopies } = useLabelLines(slug, { sku, purchaseId });
  const labels = lines.flatMap(({ item, copies }) =>
    Array.from({ length: Math.min(MAX_COPIES, Number(copies) || 0) }, (_, i) => ({ item, key: `${item.id}-${i}` })),
  );
  return (
    <div>
      <div className="no-print">
        <PageHeader
          title="Print labels"
          back={{ href: "/stock", label: "Stock" }}
          description="Choose items and how many labels of each, then print on 50 × 25 mm labels or A4."
          actions={
            <Button icon={PrintIcon} isDisabled={labels.length === 0} onPress={() => window.print()}>
              Print {labels.length} label{labels.length === 1 ? "" : "s"}
            </Button>
          }
        />
        <Card as="section" className="mb-8 max-w-3xl">
          <div className="flex flex-col gap-4">
            <ItemSearch slug={slug} onAdd={add} />
            {error ? <ErrorState message={error} /> : null}
            {lines.length > 0 ? <Picker lines={lines} onCopies={setCopies} /> : null}
          </div>
        </Card>
      </div>
      <div className="flex flex-wrap gap-[2mm]" aria-label="Label preview">
        {labels.map(({ item, key }) => (
          <Label key={key} item={item} />
        ))}
      </div>
    </div>
  );
}
