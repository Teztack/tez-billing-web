"use client";

import type { Gstr3b, Range, TaxHeads } from "@/api/admin/reports.api";
import { Download } from "@/assets/icons";
import { Button, Card, ErrorState, Spinner, Table, TableCell, TableRow } from "@/components/ui";
import { useGstr3b } from "@/hooks/use-reports";
import { csvRupees, downloadCsv } from "@/lib/csv";
import { formatInr } from "@/lib/retail";

/*
  GSTR-3B from the books: GST on sales (less returns) against input credit on purchases from GST-registered
  suppliers (less goods sent back), and what is left to pay per head. A starting point for the return —
  credit can be set off across heads there.
*/

const COLUMNS = [
  { label: "Line", isLabelHidden: true },
  { label: "Taxable value", isNumeric: true },
  { label: "IGST", isNumeric: true },
  { label: "CGST", isNumeric: true },
  { label: "SGST", isNumeric: true },
];
const HEADER = ["Line", "Taxable value", "IGST", "CGST", "SGST"];

const signed = (paise: number) => (paise < 0 ? `−${formatInr(-paise)}` : formatInr(paise));

export function gstr3bLines(r: Gstr3b): Array<[string, TaxHeads | null, Omit<TaxHeads, "taxableMinor">]> {
  return [
    ["3.1(a) Outward taxable supplies", r.outward, r.outward],
    ["4(A)(5) Input credit, all other", r.inputCredit, r.inputCredit],
    ["Tax to pay (credit if below zero)", null, r.net],
  ];
}

export function Gstr3bCard({ slug, range }: { slug: string; range: Range }) {
  const { data, error, isPending } = useGstr3b(slug, range);
  const lines = data ? gstr3bLines(data) : [];
  const csvRows = lines.map(([l, base, t]) => [
    l,
    base ? csvRupees(base.taxableMinor) : "",
    csvRupees(t.igstMinor),
    csvRupees(t.cgstMinor),
    csvRupees(t.sgstMinor),
  ]);
  const action = (
    <Button
      variant="secondary"
      size="sm"
      icon={Download}
      isDisabled={!data}
      onPress={() => downloadCsv(`gstr-3b-${range.from}-to-${range.to}.csv`, HEADER, csvRows)}
    >
      Download CSV
    </Button>
  );
  return (
    <Card as="section" title="GSTR-3B summary" description="GST on sales against input credit on purchases, from your books." actions={action}>
      {isPending ? <Spinner label="Working out GSTR-3B" /> : null}
      {error ? <ErrorState message={error.message} /> : null}
      {data ? (
        <div className="flex flex-col gap-3">
          <Table caption="GSTR-3B summary" columns={COLUMNS} isBare>
            {lines.map(([label, base, t]) => (
              <TableRow key={label}>
                <TableCell className="font-medium">{label}</TableCell>
                <TableCell isNumeric>{base ? formatInr(base.taxableMinor) : ""}</TableCell>
                <TableCell isNumeric>{signed(t.igstMinor)}</TableCell>
                <TableCell isNumeric>{signed(t.cgstMinor)}</TableCell>
                <TableCell isNumeric>{signed(t.sgstMinor)}</TableCell>
              </TableRow>
            ))}
          </Table>
          {data.unregisteredPurchasesMinor > 0 ? (
            <p className="text-sm text-muted">{formatInr(data.unregisteredPurchasesMinor)} bought from suppliers without a GSTIN gives no input credit.</p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
