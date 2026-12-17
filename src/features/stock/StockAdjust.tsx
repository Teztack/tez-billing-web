"use client";

import { useState } from "react";
import type { AdjustReason } from "@/api/admin/stock.api";
import { Button, Card, ErrorState, PageHeader, Segmented, SuccessNotice, TextInput } from "@/components/ui";
import { ItemSearch } from "@/features/shared/ItemSearch";
import { useAdjustStock } from "@/hooks/use-stock";
import { ApiError } from "@/lib/api-client";
import { ScannedItems, useScannedLines, type ScannedLine } from "./ScannedItems";

/*
  Adjust stock with a reason. Damaged and lost take pieces out, found puts them back: type how many.
  "Other" goes either way (a minus sign takes stock out). Cost stays as it is.
*/

const REASONS: Array<{ value: AdjustReason; label: string }> = [
  { value: "damaged", label: "Damaged" },
  { value: "lost", label: "Lost" },
  { value: "found", label: "Found" },
  { value: "other", label: "Other" },
];

const HINT: Record<AdjustReason, string> = {
  damaged: "Pieces that can no longer be sold come out of stock.",
  lost: "Pieces missing from the shelf come out of stock.",
  found: "Pieces that turned up go back into stock.",
  other: "Type a number to add stock, or a minus number (−2) to take it out.",
};

/** The signed change for each line: damaged / lost take out, found adds, other as typed. */
export function deltasFor(reason: AdjustReason, lines: readonly ScannedLine[]): Array<{ variantId: string; qtyDelta: number }> {
  const sign = reason === "damaged" || reason === "lost" ? -1 : 1;
  return lines
    .map((l) => ({ variantId: l.variantId, typed: Number(l.qty) || 0 }))
    .map(({ variantId, typed }) => ({ variantId, qtyDelta: reason === "other" ? typed : sign * Math.abs(typed) }))
    .filter((l) => l.qtyDelta !== 0);
}

export function StockAdjust({ slug }: { slug: string }) {
  const adjust = useAdjustStock(slug);
  const scanned = useScannedLines();
  const [reason, setReason] = useState<AdjustReason>("damaged");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState<number | null>(null);
  const deltas = deltasFor(reason, scanned.lines);

  function save() {
    adjust.mutate(
      { reason, note: note.trim() || undefined, lines: deltas },
      {
        onSuccess: () => {
          setSaved(deltas.length);
          scanned.clear();
          setNote("");
        },
      },
    );
  }

  const error = adjust.error instanceof ApiError ? adjust.error : null;
  return (
    <div>
      <PageHeader
        title="Adjust stock"
        back={{ href: "/stock", label: "Stock" }}
        description="Correct stock for damage, loss or pieces found. Every change is kept in the item's history."
      />
      <Card as="section" className="max-w-3xl">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <span aria-hidden className="text-sm font-medium text-fg">
              Reason
            </span>
            <Segmented label="Reason" options={REASONS} value={reason} onChange={setReason} />
            <p className="text-sm text-muted">{HINT[reason]}</p>
          </div>
          <ItemSearch
            slug={slug}
            onAdd={(item) => {
              scanned.add(item);
              setSaved(null);
            }}
          />
          {scanned.lines.length > 0 ? <ScannedItems lines={scanned.lines} qtyLabel="Pieces" onQty={scanned.setQty} onRemove={scanned.remove} /> : null}
          <TextInput label="Note (optional)" value={note} onChange={setNote} placeholder="e.g. Torn in the trial room" />
          {saved !== null ? <SuccessNotice>Stock adjusted for {saved} item(s).</SuccessNotice> : null}
          {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
          <div>
            <Button isDisabled={deltas.length === 0} isLoading={adjust.isPending} onPress={save}>
              {adjust.isPending ? "Saving…" : "Save adjustment"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
