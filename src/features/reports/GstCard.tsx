"use client";

import type { GstRow, Range } from "@/api/admin/reports.api";
import { Download } from "@/assets/icons";
import { Button, Card } from "@/components/ui";
import { useGst } from "@/hooks/use-reports";
import { csvRupees, toCsv } from "@/lib/csv";
import { formatInr, formatPercent } from "@/lib/retail";

/*
  GST by HSN and rate, net of credit notes — the starting point for GSTR-1's
  HSN summary and GSTR-3B. Download as CSV for the accountant.
*/

const COLUMNS = ["HSN", "GST rate %", "Qty", "Taxable value", "CGST", "SGST", "IGST", "Total", "Returned taxable"];
const PERCENT = 100;

function totals(rows: GstRow[]) {
  const sum = (pick: (r: GstRow) => number) => rows.reduce((a, r) => a + pick(r), 0);
  return {
    qty: sum((r) => r.qty),
    taxable: sum((r) => r.taxableMinor),
    cgst: sum((r) => r.cgstMinor),
    sgst: sum((r) => r.sgstMinor),
    igst: sum((r) => r.igstMinor),
    total: sum((r) => r.totalMinor),
  };
}

function download(rows: GstRow[], range: Range) {
  const csv = toCsv(
    COLUMNS,
    rows.map((r) => [
      r.hsnCode,
      r.rateBp / PERCENT,
      r.qty,
      csvRupees(r.taxableMinor),
      csvRupees(r.cgstMinor),
      csvRupees(r.sgstMinor),
      csvRupees(r.igstMinor),
      csvRupees(r.totalMinor),
      csvRupees(r.returnedTaxableMinor),
    ]),
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = `gst-${range.from}-to-${range.to}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

const num = "px-3 py-2.5 text-right tabular-nums";

export function GstCard({ slug, range }: { slug: string; range: Range }) {
  const rows = useGst(slug, range).data ?? [];
  const t = totals(rows);
  const action = (
    <Button variant="secondary" size="sm" icon={Download} isDisabled={rows.length === 0} onPress={() => download(rows, range)}>
      Download CSV
    </Button>
  );
  return (
    <Card as="section" title="GST by HSN and rate" description="Sales minus credit notes in this period." actions={action}>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">No taxable sales in this period.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 text-sm">
            <caption className="sr-only">GST by HSN and rate</caption>
            <thead>
              <tr className="border-b border-line text-left text-xs text-subtle">
                <th className="py-2.5 pr-3 font-medium">HSN</th>
                <th className={`${num} font-medium`}>Rate</th>
                <th className={`${num} font-medium`}>Qty</th>
                <th className={`${num} font-medium`}>Taxable</th>
                <th className={`${num} font-medium`}>CGST</th>
                <th className={`${num} font-medium`}>SGST</th>
                <th className={`${num} font-medium`}>IGST</th>
                <th className={`${num} font-medium`}>Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.hsnCode}-${r.rateBp}`} className="border-b border-line text-fg">
                  <td className="py-2.5 pr-3">{r.hsnCode}</td>
                  <td className={num}>{formatPercent(r.rateBp)}</td>
                  <td className={num}>{r.qty}</td>
                  <td className={num}>{formatInr(r.taxableMinor)}</td>
                  <td className={num}>{formatInr(r.cgstMinor)}</td>
                  <td className={num}>{formatInr(r.sgstMinor)}</td>
                  <td className={num}>{formatInr(r.igstMinor)}</td>
                  <td className={num}>{formatInr(r.totalMinor)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-semibold text-fg">
                <th scope="row" className="py-2.5 pr-3 text-left">
                  Total
                </th>
                <td className={num} />
                <td className={num}>{t.qty}</td>
                <td className={num}>{formatInr(t.taxable)}</td>
                <td className={num}>{formatInr(t.cgst)}</td>
                <td className={num}>{formatInr(t.sgst)}</td>
                <td className={num}>{formatInr(t.igst)}</td>
                <td className={num}>{formatInr(t.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </Card>
  );
}
