"use client";

import { useEffect, useState } from "react";
import { searchItems } from "@/api/account/billing.api";
import type { Supplier } from "@/api/admin/purchases.api";
import { AlertIcon, DeleteIcon } from "@/assets/icons";
import { Button, Card, ErrorState, inputClass, Select, SuccessNotice, Table, TableCell, TableRow, TextInput } from "@/components/ui";
import { ItemSearch } from "@/features/shared/ItemSearch";
import { useCreatePurchase } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { axesText, formatInr } from "@/lib/retail";
import { draftValueMinor, GST_RATES, toPurchaseInput, type DraftLine, type PurchaseDraft } from "./drafts";

/*
  Check a supplier's bill that was read: the supplier (found by GSTIN), invoice number and date, and each line —
  which catalog item it is (suggested from the description), quantity, rate before GST and the GST rate. Lines
  whose numbers didn't multiply out when read are marked. Saving makes the purchase: stock in, average cost,
  what the store owes.
*/

const COLUMNS = [
  { label: "Read from the bill" },
  { label: "Item" },
  { label: "Qty" },
  { label: "Rate (₹)" },
  { label: "GST" },
  { label: "Remove", isLabelHidden: true },
];
/** The first words of a description find the item (sizes and colours often come after the name). */
const MATCH_WORDS = 2;
const BP_PER_PERCENT = 100;

type SetLine = (key: string, patch: Partial<DraftLine>) => void;

function ItemCell({ slug, line, setLine }: { slug: string; line: DraftLine; setLine: SetLine }) {
  const [isPicking, setIsPicking] = useState(false);
  if (isPicking || !line.item) {
    return (
      <div className="min-w-56">
        <ItemSearch
          slug={slug}
          onAdd={(item) => {
            setLine(line.key, { item });
            setIsPicking(false);
          }}
        />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span>
        {line.item.styleName} <span className="text-muted">{axesText(line.item.axes)}</span>
      </span>
      <Button variant="ghost" size="sm" onPress={() => setIsPicking(true)}>
        Change
      </Button>
    </div>
  );
}

function LineRow({ slug, line, setLine, onRemove }: { slug: string; line: DraftLine; setLine: SetLine; onRemove: () => void }) {
  return (
    <TableRow>
      <TableCell>
        <span className="block font-medium text-fg">{line.description || "—"}</span>
        <span className="block text-xs text-subtle">{line.hsnCode ? `HSN ${line.hsnCode}` : "No HSN read"}</span>
        {line.isConsistent ? null : (
          <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-warning">
            <AlertIcon aria-hidden className="size-3.5" /> Check the numbers
          </span>
        )}
      </TableCell>
      <TableCell>
        <ItemCell slug={slug} line={line} setLine={setLine} />
      </TableCell>
      <TableCell>
        <TextInput
          label={`Quantity of ${line.description}`}
          isLabelHidden
          inputMode="numeric"
          value={line.qty}
          onChange={(qty) => setLine(line.key, { qty })}
          className="w-20"
        />
      </TableCell>
      <TableCell>
        <TextInput
          label={`Rate of ${line.description}`}
          isLabelHidden
          inputMode="decimal"
          value={line.rate}
          onChange={(rate) => setLine(line.key, { rate })}
          className="w-28"
        />
      </TableCell>
      <TableCell>
        <label>
          <span className="sr-only">GST on {line.description}</span>
          <select value={String(line.gstBp)} onChange={(e) => setLine(line.key, { gstBp: Number(e.target.value) })} className={`${inputClass} w-24`}>
            {GST_RATES.map((bp) => (
              <option key={bp} value={bp}>
                {bp / BP_PER_PERCENT}%
              </option>
            ))}
          </select>
        </label>
      </TableCell>
      <TableCell>
        <Button variant="ghost" size="sm" icon={DeleteIcon} label={`Remove ${line.description}`} onPress={onRemove}>
          Remove
        </Button>
      </TableCell>
    </TableRow>
  );
}

/** Suggests an item for each line from its first words (the owner changes any that are wrong). */
function useSuggestions(slug: string, draft: PurchaseDraft, setLine: SetLine) {
  useEffect(() => {
    let isCancelled = false;
    void (async () => {
      for (const line of draft.lines) {
        if (line.item || !line.description) continue;
        const words = line.description.split(/\s+/).slice(0, MATCH_WORDS).join(" ");
        const found = await searchItems(slug, words).catch(() => []);
        if (isCancelled) return;
        if (found[0]) setLine(line.key, { item: found[0] });
      }
    })();
    return () => {
      isCancelled = true;
    };
    // Suggest once, when the bill has been read
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per read bill; later edits are the owner's
  }, []);
}

export function PurchaseReview({
  slug,
  initial,
  suppliers,
  fileName,
  onSaved,
}: {
  slug: string;
  initial: PurchaseDraft;
  suppliers: Supplier[];
  fileName: string;
  onSaved: (number: string) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  // One key per bill: a double click saves one purchase, not two
  const [saveKey] = useState(() => crypto.randomUUID());
  const create = useCreatePurchase(slug);
  const setLine: SetLine = (key, patch) => setDraft((d) => ({ ...d, lines: d.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) }));
  useSuggestions(slug, draft, setLine);
  const value = draftValueMinor(draft);
  const apiError = create.error instanceof ApiError ? create.error : null;

  function save() {
    const result = toPurchaseInput(draft);
    if ("error" in result) return setProblem(result.error);
    setProblem(null);
    create.mutate({ input: result.value, idempotencyKey: saveKey }, { onSuccess: (purchase) => onSaved(purchase.number) });
  }

  return (
    <Card as="section" title={`Supplier bill · ${fileName}`} description="Check what was read, match each line to an item, then save the purchase.">
      <div className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Select label="Supplier" value={draft.supplierId} onChange={(supplierId) => setDraft((d) => ({ ...d, supplierId }))}>
            <option value="">Choose…</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          <TextInput label="Supplier's invoice number" value={draft.invoiceNumber} onChange={(invoiceNumber) => setDraft((d) => ({ ...d, invoiceNumber }))} />
          <TextInput label="Invoice date" type="date" value={draft.date} onChange={(date) => setDraft((d) => ({ ...d, date }))} />
        </div>
        <Table caption={`Lines read from ${fileName}`} columns={COLUMNS} isBare>
          {draft.lines.map((line) => (
            <LineRow
              key={line.key}
              slug={slug}
              line={line}
              setLine={setLine}
              onRemove={() => setDraft((d) => ({ ...d, lines: d.lines.filter((l) => l.key !== line.key) }))}
            />
          ))}
        </Table>
        <p className="text-sm text-muted tabular-nums">
          Lines before GST: <span className="font-medium text-fg">{formatInr(value)}</span>
          {draft.readTotalMinor !== null ? ` · total read from the bill (with GST): ${formatInr(draft.readTotalMinor)}` : ""}
        </p>
        {problem ? <p className="text-sm font-medium text-danger">{problem}</p> : null}
        {apiError ? <ErrorState message={apiError.message} requestId={apiError.requestId} /> : null}
        {create.isSuccess ? <SuccessNotice>Purchase saved.</SuccessNotice> : null}
        <div>
          <Button isLoading={create.isPending} isDisabled={create.isSuccess} onPress={save}>
            {create.isPending ? "Saving…" : "Save purchase"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
