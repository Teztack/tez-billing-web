"use client";

import type { ProfitAndLoss, Range } from "@/api/admin/reports.api";
import { Download } from "@/assets/icons";
import { Button, Card, ErrorState, Spinner } from "@/components/ui";
import { useProfit } from "@/hooks/use-reports";
import { csvRupees, downloadCsv } from "@/lib/csv";
import { formatInr } from "@/lib/retail";

/*
  Profit and loss for the period, on the books: sales at taxable value (GST is not the store's money), less
  returns and the average cost of what was sold, less expenses and stock written off.
*/

const label = (category: string) => category.charAt(0).toUpperCase() + category.slice(1).replace(/_/g, " ");

/** The statement as (label, amount, isTotal) lines — shown on screen and downloaded alike. */
export function statementLines(p: ProfitAndLoss): Array<[string, number, boolean]> {
  return [
    ["Sales (before GST)", p.salesMinor, false],
    ["Less returns", -p.returnsMinor, false],
    ["Net sales", p.netSalesMinor, true],
    ["Less cost of goods sold", -p.costOfSalesMinor, false],
    ["Gross profit", p.grossProfitMinor, true],
    ...p.expensesByCategory.map((e): [string, number, boolean] => [`Less ${label(e.category)}`, -e.amountMinor, false]),
    ["Less stock written off", -p.stockLossMinor, false],
    ["Net profit", p.netProfitMinor, true],
  ];
}

const signed = (paise: number) => (paise < 0 ? `−${formatInr(-paise)}` : formatInr(paise));

export function ProfitCard({ slug, range }: { slug: string; range: Range }) {
  const { data, error, isPending } = useProfit(slug, range);
  const lines = data ? statementLines(data) : [];
  const action = (
    <Button
      variant="secondary"
      size="sm"
      icon={Download}
      isDisabled={!data}
      onPress={() =>
        downloadCsv(
          `profit-and-loss-${range.from}-to-${range.to}.csv`,
          ["Line", "Amount"],
          lines.map(([l, v]) => [l, csvRupees(v)]),
        )
      }
    >
      Download CSV
    </Button>
  );
  return (
    <Card as="section" title="Profit and loss" description="Before GST, at the average cost of what was sold." actions={action}>
      {isPending ? <Spinner label="Working out profit" /> : null}
      {error ? <ErrorState message={error.message} /> : null}
      <dl className="flex max-w-lg flex-col gap-2 text-sm">
        {lines.map(([term, value, isTotal]) => (
          <div key={term} className={isTotal ? "flex justify-between gap-4 border-t border-line pt-2 font-semibold text-fg" : "flex justify-between gap-4"}>
            <dt className={isTotal ? undefined : "text-muted"}>{term}</dt>
            <dd className="tabular-nums">{signed(value)}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
