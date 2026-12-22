"use client";

import { useState } from "react";
import type { ImportResult } from "@/api/admin/retail-admin.api";
import { Button, Card, ErrorState, SuccessNotice, Table, TableCell, TableRow, TextInput } from "@/components/ui";
import { useImportCatalog } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { toImportRows, type DraftPrice } from "./drafts";

/*
  Check a price list that was read: each item's code (suggested from its name), name, HSN, MRP and selling price.
  "Check" asks the catalog import what it would do (nothing saved); "Add to catalog" adds the items. Sizes and
  colours are added on the item afterwards, as for any new item.
*/

const COLUMNS = [
  { label: "Code" },
  { label: "Name" },
  { label: "HSN" },
  { label: "MRP (₹)" },
  { label: "Price (₹)" },
  { label: "Remove", isLabelHidden: true },
];

type SetRow = (key: string, patch: Partial<DraftPrice>) => void;

function PriceRow({ row, setRow, onRemove }: { row: DraftPrice; setRow: SetRow; onRemove: () => void }) {
  const field = (key: keyof Omit<DraftPrice, "key">, label: string, width: string) => (
    <TextInput
      label={`${label} of ${row.name || "this item"}`}
      isLabelHidden
      value={row[key]}
      onChange={(v) => setRow(row.key, { [key]: v })}
      className={width}
    />
  );
  return (
    <TableRow>
      <TableCell>{field("code", "Code", "w-28")}</TableCell>
      <TableCell>{field("name", "Name", "min-w-48")}</TableCell>
      <TableCell>{field("hsnCode", "HSN", "w-24")}</TableCell>
      <TableCell>{field("mrp", "MRP", "w-24")}</TableCell>
      <TableCell>{field("price", "Price", "w-24")}</TableCell>
      <TableCell>
        <Button variant="ghost" size="sm" label={`Remove ${row.name}`} onPress={onRemove}>
          Remove
        </Button>
      </TableCell>
    </TableRow>
  );
}

function Outcome({ result, isDryRun }: { result: ImportResult; isDryRun: boolean }) {
  const count = `${result.stylesCreated} item${result.stylesCreated === 1 ? "" : "s"}`;
  return (
    <div className="flex flex-col gap-2 text-sm">
      {isDryRun ? (
        <p className="text-muted">{result.problems.length === 0 ? `Ready: ${count} would be added.` : `${count} would be added; fix the rows below first.`}</p>
      ) : (
        <SuccessNotice>{count} added to the catalog.</SuccessNotice>
      )}
      {result.problems.map((p) => (
        <p key={`${p.row}-${p.message}`} className="font-medium text-danger">
          Row {p.row}: {p.message}
        </p>
      ))}
    </div>
  );
}

export function PriceListReview({ slug, initial, fileName }: { slug: string; initial: DraftPrice[]; fileName: string }) {
  const [rows, setRows] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const [last, setLast] = useState<{ result: ImportResult; isDryRun: boolean } | null>(null);
  const importing = useImportCatalog(slug);
  const setRow: SetRow = (key, patch) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const apiError = importing.error instanceof ApiError ? importing.error : null;

  function send(isDryRun: boolean) {
    const result = toImportRows(rows);
    if ("error" in result) return setProblem(result.error);
    setProblem(null);
    importing.mutate({ rows: result.value, isDryRun }, { onSuccess: (r) => setLast({ result: r, isDryRun }) });
  }

  return (
    <Card as="section" title={`Price list · ${fileName}`} description="Check the items read; codes are suggested from the names — change them to your own.">
      <div className="flex flex-col gap-5">
        <Table caption={`Items read from ${fileName}`} columns={COLUMNS} isBare>
          {rows.map((row) => (
            <PriceRow key={row.key} row={row} setRow={setRow} onRemove={() => setRows((rs) => rs.filter((r) => r.key !== row.key))} />
          ))}
        </Table>
        {problem ? <p className="text-sm font-medium text-danger">{problem}</p> : null}
        {apiError ? <ErrorState message={apiError.message} requestId={apiError.requestId} /> : null}
        {last ? <Outcome result={last.result} isDryRun={last.isDryRun} /> : null}
        <div className="flex gap-2">
          <Button variant="secondary" isLoading={importing.isPending} onPress={() => send(true)}>
            Check
          </Button>
          <Button isLoading={importing.isPending} onPress={() => send(false)}>
            Add to catalog
          </Button>
        </div>
      </div>
    </Card>
  );
}
