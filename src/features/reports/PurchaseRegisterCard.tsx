"use client";

import type { Range, RegisterRow } from "@/api/admin/reports.api";
import { Download } from "@/assets/icons";
import { Button, Card, ErrorState, Spinner, Table, TableCell, TableRow } from "@/components/ui";
import { usePurchaseRegister } from "@/hooks/use-reports";
import { csvRupees, downloadCsv } from "@/lib/csv";
import { formatInr } from "@/lib/retail";

/* The purchase register: every supplier bill dated in the period, and goods sent back as negative rows. */

const COLUMNS = [
  { label: "Date" },
  { label: "Supplier" },
  { label: "Their bill" },
  { label: "Taxable", isNumeric: true },
  { label: "GST", isNumeric: true },
  { label: "Total", isNumeric: true },
];
const HEADER = ["Date", "Entry", "Supplier", "Supplier GSTIN", "Supplier invoice", "Taxable value", "IGST", "CGST", "SGST", "Other charges", "Total"];

const signed = (paise: number) => (paise < 0 ? `−${formatInr(-paise)}` : formatInr(paise));
const gstOf = (r: RegisterRow) => r.igstMinor + r.cgstMinor + r.sgstMinor;

export const registerCsvRows = (rows: readonly RegisterRow[]) =>
  rows.map((r) => [
    r.date,
    r.number,
    r.supplierName,
    r.supplierGstin ?? "",
    r.supplierInvoiceNumber,
    csvRupees(r.taxableMinor),
    csvRupees(r.igstMinor),
    csvRupees(r.cgstMinor),
    csvRupees(r.sgstMinor),
    csvRupees(r.otherChargesMinor),
    csvRupees(r.totalMinor),
  ]);

export function PurchaseRegisterCard({ slug, range }: { slug: string; range: Range }) {
  const { data, error, isPending } = usePurchaseRegister(slug, range);
  const rows = data ?? [];
  const action = (
    <Button
      variant="secondary"
      size="sm"
      icon={Download}
      isDisabled={rows.length === 0}
      onPress={() => downloadCsv(`purchase-register-${range.from}-to-${range.to}.csv`, HEADER, registerCsvRows(rows))}
    >
      Download CSV
    </Button>
  );
  return (
    <Card as="section" title="Purchase register" description="Supplier bills dated in this period; goods sent back show as minus." actions={action}>
      {isPending ? <Spinner label="Loading purchases" /> : null}
      {error ? <ErrorState message={error.message} /> : null}
      {data && rows.length === 0 ? <p className="py-6 text-center text-sm text-muted">No purchases in this period.</p> : null}
      {rows.length > 0 ? (
        <Table caption="Purchase register" columns={COLUMNS} isBare>
          {rows.map((r) => (
            <TableRow key={`${r.kind}-${r.id}`}>
              <TableCell isMuted className="whitespace-nowrap">
                {r.date}
              </TableCell>
              <TableCell>
                {r.supplierName}
                {r.supplierGstin ? <span className="block text-xs text-subtle">{r.supplierGstin}</span> : null}
              </TableCell>
              <TableCell>
                {r.kind === "debit_note" ? `Return ${r.number}` : r.supplierInvoiceNumber}
                <span className="block text-xs text-subtle">{r.kind === "debit_note" ? r.supplierInvoiceNumber : r.number}</span>
              </TableCell>
              <TableCell isNumeric>{signed(r.taxableMinor)}</TableCell>
              <TableCell isNumeric isMuted>
                {signed(gstOf(r))}
              </TableCell>
              <TableCell isNumeric>{signed(r.totalMinor)}</TableCell>
            </TableRow>
          ))}
        </Table>
      ) : null}
    </Card>
  );
}
