"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { importOldBills, setOpeningDue, type ImportOutcome } from "@/api/admin/old-sales.api";
import { Button, Card, ErrorState, SuccessNotice, Table, TableCell, TableRow, TextInput, inputClass } from "@/components/ui";
import { ApiError } from "@/lib/api-client";
import { GST_RATES } from "./drafts";
import { toDueInputs, toImportBill, type DueRow, type OldBillDraft, type OldLine } from "./old-sales";

/*
  Old sales from before Tezretail, checked before they come in:
    an old bill  → an imported bill (its own number and date; no stock, cash or udhar moved; out of GST reports)
    a dues register → each customer's opening balance (their old udhar), adding customers who are new
*/

const LINE_COLUMNS = [{ label: "Item" }, { label: "HSN" }, { label: "Qty" }, { label: "Rate (₹)" }, { label: "GST" }, { label: "Amount (₹)" }];
const DUE_COLUMNS = [{ label: "Name" }, { label: "Mobile" }, { label: "Owes (₹)" }, { label: "Remove", isLabelHidden: true }];
const BP_PER_PERCENT = 100;

type SetLine = (key: string, patch: Partial<OldLine>) => void;

function OldLineRow({ line, setLine }: { line: OldLine; setLine: SetLine }) {
  const field = (key: "description" | "hsnCode" | "qty" | "rate" | "amount", label: string, width: string) => (
    <TextInput
      label={`${label} of ${line.description || "this line"}`}
      isLabelHidden
      value={line[key]}
      onChange={(v) => setLine(line.key, { [key]: v })}
      className={width}
    />
  );
  return (
    <TableRow>
      <TableCell>{field("description", "Item", "min-w-48")}</TableCell>
      <TableCell>{field("hsnCode", "HSN", "w-24")}</TableCell>
      <TableCell>{field("qty", "Quantity", "w-16")}</TableCell>
      <TableCell>{field("rate", "Rate", "w-24")}</TableCell>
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
      <TableCell>{field("amount", "Amount", "w-24")}</TableCell>
    </TableRow>
  );
}

function Problems({ outcome }: { outcome: ImportOutcome }) {
  return (
    <>
      {outcome.problems.map((p) => (
        <p key={`${p.row}-${p.message}`} className="text-sm font-medium text-danger">
          {p.message}
        </p>
      ))}
    </>
  );
}

function OldBillOutcome({ outcome, wasDryRun, isDone }: { outcome: ImportOutcome | undefined; wasDryRun: boolean; isDone: boolean }) {
  if (!outcome) return null;
  if (isDone) return <SuccessNotice>Brought in. It is in Bills, marked imported.</SuccessNotice>;
  if (wasDryRun && outcome.problems.length === 0) return <p className="text-sm text-muted">Ready to bring in.</p>;
  return <Problems outcome={outcome} />;
}

export function OldBillReview({ slug, initial, fileName }: { slug: string; initial: OldBillDraft; fileName: string }) {
  const [draft, setDraft] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: (isDryRun: boolean) => {
      const row = toImportBill(draft);
      if ("error" in row) throw new Error(row.error);
      return importOldBills(slug, [row.value], isDryRun);
    },
    onSuccess: (_o, isDryRun) => (isDryRun ? undefined : client.invalidateQueries({ queryKey: ["bills", slug] })),
  });
  const setLine: SetLine = (key, patch) => setDraft((d) => ({ ...d, lines: d.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) }));
  const isDone = save.data !== undefined && save.data.imported > 0 && save.variables === false;
  const error = save.error instanceof ApiError ? save.error : null;
  function send(isDryRun: boolean) {
    const row = toImportBill(draft);
    if ("error" in row) return setProblem(row.error);
    setProblem(null);
    save.mutate(isDryRun);
  }
  return (
    <Card
      as="section"
      title={`Old bill · ${fileName}`}
      description="Comes in with its own number and date. It doesn't move stock, cash or udhar, and GST reports leave it out."
    >
      <div className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextInput label="Bill number" value={draft.invoiceNumber} onChange={(invoiceNumber) => setDraft((d) => ({ ...d, invoiceNumber }))} />
          <TextInput label="Bill date" type="date" value={draft.date} onChange={(date) => setDraft((d) => ({ ...d, date }))} />
          <TextInput
            label="Customer's mobile (optional)"
            inputMode="tel"
            value={draft.customerPhone}
            onChange={(customerPhone) => setDraft((d) => ({ ...d, customerPhone }))}
          />
          <TextInput label="Customer's name (optional)" value={draft.customerName} onChange={(customerName) => setDraft((d) => ({ ...d, customerName }))} />
        </div>
        <Table caption={`Lines read from ${fileName}`} columns={LINE_COLUMNS} isBare>
          {draft.lines.map((line) => (
            <OldLineRow key={line.key} line={line} setLine={setLine} />
          ))}
        </Table>
        <TextInput
          label="Bill total (₹, as printed)"
          inputMode="decimal"
          value={draft.total}
          onChange={(total) => setDraft((d) => ({ ...d, total }))}
          className="max-w-48"
        />
        {problem ? <p className="text-sm font-medium text-danger">{problem}</p> : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
        <OldBillOutcome outcome={save.data} wasDryRun={save.variables === true} isDone={isDone} />
        <div className="flex gap-2">
          <Button variant="secondary" isLoading={save.isPending} isDisabled={isDone} onPress={() => send(true)}>
            Check
          </Button>
          <Button isLoading={save.isPending} isDisabled={isDone} onPress={() => send(false)}>
            Bring in
          </Button>
        </div>
      </div>
    </Card>
  );
}

function DueRowView({ row, setRow, onRemove }: { row: DueRow; setRow: (key: string, patch: Partial<DueRow>) => void; onRemove: () => void }) {
  return (
    <TableRow>
      <TableCell>
        <TextInput label={`Name on row ${row.key}`} isLabelHidden value={row.name} onChange={(name) => setRow(row.key, { name })} className="min-w-40" />
      </TableCell>
      <TableCell>
        <TextInput
          label={`Mobile of ${row.name || row.key}`}
          isLabelHidden
          inputMode="tel"
          value={row.phone}
          onChange={(phone) => setRow(row.key, { phone })}
          className="w-36"
        />
      </TableCell>
      <TableCell>
        <TextInput
          label={`What ${row.name || row.key} owes`}
          isLabelHidden
          inputMode="decimal"
          value={row.due}
          onChange={(due) => setRow(row.key, { due })}
          className="w-28"
        />
      </TableCell>
      <TableCell>
        <Button variant="ghost" size="sm" label={`Remove ${row.name || row.phone}`} onPress={onRemove}>
          Remove
        </Button>
      </TableCell>
    </TableRow>
  );
}

export function DuesReview({ slug, initial, fileName }: { slug: string; initial: DueRow[]; fileName: string }) {
  const [rows, setRows] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: async () => {
      const inputs = toDueInputs(rows);
      if ("error" in inputs) throw new Error(inputs.error);
      let added = 0;
      for (const due of inputs.value) if ((await setOpeningDue(slug, due)) === "added") added++;
      return { saved: inputs.value.length, added };
    },
    onSuccess: () => Promise.all(["customers", "dues"].map((key) => client.invalidateQueries({ queryKey: [key, slug] }))),
  });
  const setRow = (key: string, patch: Partial<DueRow>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const error = save.error instanceof ApiError ? save.error : null;
  function send() {
    const inputs = toDueInputs(rows);
    if ("error" in inputs) return setProblem(inputs.error);
    setProblem(null);
    save.mutate();
  }
  return (
    <Card
      as="section"
      title={`Dues register · ${fileName}`}
      description="Each customer's old udhar becomes their opening balance in Dues. New customers are added."
    >
      <div className="flex flex-col gap-5">
        <Table caption={`Customers read from ${fileName}`} columns={DUE_COLUMNS} isBare>
          {rows.map((row) => (
            <DueRowView key={row.key} row={row} setRow={setRow} onRemove={() => setRows((rs) => rs.filter((r) => r.key !== row.key))} />
          ))}
        </Table>
        {problem ? <p className="text-sm font-medium text-danger">{problem}</p> : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
        {save.data ? <SuccessNotice>{`Opening balances saved for ${save.data.saved} customers (${save.data.added} new).`}</SuccessNotice> : null}
        <div>
          <Button isLoading={save.isPending} isDisabled={save.isSuccess} onPress={send}>
            Save opening balances
          </Button>
        </div>
      </div>
    </Card>
  );
}
