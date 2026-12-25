"use client";

import { useState } from "react";
import type { CountResult } from "@/api/admin/stock.api";
import { Button, ErrorState, Modal, SuccessNotice, Table, TableCell, TableRow, TextInput } from "@/components/ui";
import { ItemSearch } from "@/features/shared/ItemSearch";
import { useCountStock } from "@/hooks/use-stock";
import { ApiError } from "@/lib/api-client";
import { ScannedItems, useScannedLines, type ScannedLine } from "./ScannedItems";
import { signedQty } from "./stock-labels";

/*
  Physical stock count: scan every piece on a shelf (each scan adds one) or type the count, then save.
  The counted quantities replace the books; differences are recorded as a stock count in each item's history.
  A sheet over the stock list; after saving it shows what changed.
*/

const RESULT_COLUMNS = [
  { label: "Item" },
  { label: "Books said", isNumeric: true },
  { label: "Counted", isNumeric: true },
  { label: "Difference", isNumeric: true },
];

function Results({ result, names }: { result: CountResult; names: Map<string, string> }) {
  const changed = result.lines.filter((l) => l.delta !== 0).length;
  return (
    <section aria-label="Count saved" className="flex flex-col gap-4">
      <SuccessNotice>{changed === 0 ? "Everything matched the books." : `${changed} item(s) corrected to the counted quantity.`}</SuccessNotice>
      <Table caption="Count result" columns={RESULT_COLUMNS} isBare>
        {result.lines.map((l) => (
          <TableRow key={l.variantId}>
            <TableCell>{names.get(l.variantId) ?? l.variantId}</TableCell>
            <TableCell isNumeric isMuted>
              {l.before}
            </TableCell>
            <TableCell isNumeric>{l.counted}</TableCell>
            <TableCell isNumeric className={l.delta === 0 ? "text-subtle" : "font-semibold"}>
              {l.delta === 0 ? "—" : signedQty(l.delta)}
            </TableCell>
          </TableRow>
        ))}
      </Table>
    </section>
  );
}

const countsOf = (lines: readonly ScannedLine[]) => lines.map((l) => ({ variantId: l.variantId, countedQty: Math.max(0, Number(l.qty) || 0) }));

function CountBody({ slug, onClose }: { slug: string; onClose: () => void }) {
  const count = useCountStock(slug);
  const scanned = useScannedLines();
  const [note, setNote] = useState("");
  const [names, setNames] = useState<Map<string, string>>(new Map());

  function save() {
    setNames(new Map(scanned.lines.map((l) => [l.variantId, l.name])));
    count.mutate({ note: note.trim() || undefined, lines: countsOf(scanned.lines) }, { onSuccess: () => scanned.clear() });
  }

  const error = count.error instanceof ApiError ? count.error : null;
  return (
    <Modal
      isOpen
      onClose={onClose}
      side="right"
      size="lg"
      title="Count stock"
      description="Scan every piece on a shelf, or type how many you counted. Saving makes the books match."
      footer={
        count.data ? (
          <Button onPress={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onPress={onClose}>
              Cancel
            </Button>
            <Button isDisabled={scanned.lines.length === 0} isLoading={count.isPending} onPress={save}>
              {count.isPending ? "Saving…" : "Save count"}
            </Button>
          </>
        )
      }
    >
      {count.data ? (
        <Results result={count.data} names={names} />
      ) : (
        <div className="flex flex-col gap-5">
          <ItemSearch slug={slug} onAdd={scanned.add} />
          {scanned.lines.length > 0 ? <ScannedItems lines={scanned.lines} qtyLabel="Counted" onQty={scanned.setQty} onRemove={scanned.remove} /> : null}
          <TextInput label="Note (optional)" value={note} onChange={setNote} placeholder="e.g. Rack 3, month-end count" />
          {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
        </div>
      )}
    </Modal>
  );
}

/** "Count stock" as a sheet: mounted only while open, so each count starts empty. */
export function StockCountSheet({ slug, isOpen, onClose }: { slug: string; isOpen: boolean; onClose: () => void }) {
  return isOpen ? <CountBody slug={slug} onClose={onClose} /> : null;
}
