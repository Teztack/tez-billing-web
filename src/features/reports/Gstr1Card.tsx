"use client";

import { useState } from "react";
import type { Range } from "@/api/admin/reports.api";
import { Download } from "@/assets/icons";
import { Button, Card, ErrorState, Segmented, Spinner } from "@/components/ui";
import { useGstr1 } from "@/hooks/use-reports";
import { downloadCsv } from "@/lib/csv";
import { sectionTable, type Gstr1Section } from "./gstr1-csv";

/*
  GSTR-1 sections from the period's bills: B2B (customer has a GSTIN), B2C large (another state, over
  ₹1 lakh), B2C small (added up by state and rate) and credit notes. The HSN summary is the GST card above.
  Each section downloads as CSV for the accountant or the GST offline tool.
*/

const SECTIONS: Array<{ value: Gstr1Section; label: string }> = [
  { value: "b2b", label: "B2B" },
  { value: "b2cl", label: "B2C large" },
  { value: "b2cs", label: "B2C small" },
  { value: "cdn", label: "Credit notes" },
];

const num = "px-3 py-2 text-right tabular-nums whitespace-nowrap";
const NUMERIC_FROM = /value|igst|cgst|sgst|rate/i;

export function Gstr1Card({ slug, range }: { slug: string; range: Range }) {
  const { data, error, isPending } = useGstr1(slug, range);
  const [section, setSection] = useState<Gstr1Section>("b2b");
  const table = data ? sectionTable(data, section) : null;
  const action = (
    <Button
      variant="secondary"
      size="sm"
      icon={Download}
      isDisabled={!table || table.rows.length === 0}
      onPress={() => table && downloadCsv(`gstr-1-${section}-${range.from}-to-${range.to}.csv`, table.header, table.rows)}
    >
      Download CSV
    </Button>
  );
  return (
    <Card as="section" title="GSTR-1" description="Sales by section for the GSTR-1 return; the HSN summary is the GST card above." actions={action}>
      <div className="flex flex-col gap-4">
        <Segmented label="Section" options={SECTIONS} value={section} onChange={setSection} />
        {isPending ? <Spinner label="Working out GSTR-1" /> : null}
        {error ? <ErrorState message={error.message} /> : null}
        {table && table.rows.length === 0 ? <p className="py-6 text-center text-sm text-muted">Nothing in this section for the period.</p> : null}
        {table && table.rows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 text-sm">
              <caption className="sr-only">GSTR-1 {section}</caption>
              <thead>
                <tr className="border-b border-line text-left text-xs text-subtle">
                  {table.header.map((h) => (
                    <th key={h} scope="col" className={NUMERIC_FROM.test(h) ? `${num} font-medium` : "py-2 pr-3 font-medium"}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, i) => (
                  <tr key={`${section}-${i}`} className="border-b border-line text-fg">
                    {row.map((cell, j) => (
                      <td key={table.header[j]} className={NUMERIC_FROM.test(table.header[j] ?? "") ? num : "py-2 pr-3"}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
