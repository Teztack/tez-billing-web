import type { B2csRow, CreditNoteRow, Gstr1, InvoiceRateRow } from "@/api/admin/reports.api";
import { csvRupees } from "@/lib/csv";

/* GSTR-1 sections as CSV tables (header + rows), in the order the GST portal's offline tool lists columns. */

export type Gstr1Section = "b2b" | "b2cl" | "b2cs" | "cdn";

const PERCENT = 100;
const rate = (bp: number) => bp / PERCENT;

const invoiceTable = (rows: readonly InvoiceRateRow[], hasGstin: boolean) => ({
  header: [
    ...(hasGstin ? ["GSTIN of recipient", "Receiver name"] : []),
    "Invoice number",
    "Invoice date",
    "Invoice value",
    "Place of supply",
    "Rate %",
    "Taxable value",
    "IGST",
    "CGST",
    "SGST",
  ],
  rows: rows.map((r) => [
    ...(hasGstin ? [r.customerGstin ?? "", r.customerName] : []),
    r.invoiceNumber,
    r.date,
    csvRupees(r.invoiceValueMinor),
    r.placeOfSupply,
    rate(r.rateBp),
    csvRupees(r.taxableMinor),
    csvRupees(r.igstMinor),
    csvRupees(r.cgstMinor),
    csvRupees(r.sgstMinor),
  ]),
});

const b2csTable = (rows: readonly B2csRow[]) => ({
  header: ["Type", "Place of supply", "Rate %", "Taxable value", "IGST", "CGST", "SGST"],
  rows: rows.map((r) => [
    r.isInterState ? "Inter-state" : "Intra-state",
    r.placeOfSupply,
    rate(r.rateBp),
    csvRupees(r.taxableMinor),
    csvRupees(r.igstMinor),
    csvRupees(r.cgstMinor),
    csvRupees(r.sgstMinor),
  ]),
});

const notesTable = (rows: readonly CreditNoteRow[]) => ({
  header: ["Note number", "Note date", "Recipient GSTIN", "Receiver name", "Taxable value", "IGST", "CGST", "SGST", "Note value"],
  rows: rows.map((r) => [
    r.number,
    r.date,
    r.customerGstin ?? "",
    r.customerName ?? "",
    csvRupees(r.taxableMinor),
    csvRupees(r.igstMinor),
    csvRupees(r.cgstMinor),
    csvRupees(r.sgstMinor),
    csvRupees(r.totalMinor),
  ]),
});

export function sectionTable(data: Gstr1, section: Gstr1Section) {
  if (section === "b2b") return invoiceTable(data.b2b, true);
  if (section === "b2cl") return invoiceTable(data.b2cl, false);
  if (section === "b2cs") return b2csTable(data.b2cs);
  return notesTable(data.creditNotes);
}
