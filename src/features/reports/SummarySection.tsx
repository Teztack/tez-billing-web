"use client";

import { useState } from "react";
import type { Range } from "@/api/admin/reports.api";
import { BarChart } from "@/components/charts/BarChart";
import { Card, StatTile } from "@/components/ui";
import { useSalesByDay, useSummary } from "@/hooks/use-reports";
import { formatInr, formatInrCompact } from "@/lib/retail";

/* The headline numbers, then sales by day (a single-series column chart with a table view). */

const PERCENT = 100;

const marginText = (margin: number, taxable: number) => (taxable > 0 ? `${((margin / taxable) * PERCENT).toFixed(1)}% of taxable value` : "");

export function SummaryTiles({ slug, range }: { slug: string; range: Range }) {
  const { data: s } = useSummary(slug, range);
  if (!s) return <div aria-hidden="true" className="h-28 rounded-card border border-line bg-surface" />;
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
      <StatTile
        className="sm:col-span-2"
        isHero
        label="Net sales"
        value={formatInr(s.netSalesMinor)}
        detail={`${formatInr(s.totalMinor)} sold − ${formatInr(s.returnsMinor)} returned`}
      />
      <StatTile label="Bills" value={String(s.bills)} detail={`Average ${formatInr(s.averageBillMinor)}`} />
      <StatTile label="Pieces sold" value={String(s.piecesSold)} detail={`Discounts ${formatInr(s.discountMinor)}`} />
      <StatTile label="Margin" value={formatInr(s.marginMinor)} detail={marginText(s.marginMinor, s.taxableMinor)} />
      <StatTile label="Returns" value={String(s.returns)} detail={`GST collected ${formatInr(s.taxMinor)}`} />
    </dl>
  );
}

const dayLabel = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

function DayTable({ rows }: { rows: Array<{ date: string; bills: number; totalMinor: number; returnsMinor: number }> }) {
  return (
    <table className="mt-3 w-full text-sm">
      <caption className="sr-only">Sales by day</caption>
      <thead>
        <tr className="border-b border-line text-left text-xs text-muted">
          <th className="py-1.5 font-medium">Day</th>
          <th className="py-1.5 text-right font-medium">Bills</th>
          <th className="py-1.5 text-right font-medium">Sales</th>
          <th className="py-1.5 text-right font-medium">Returns</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.date} className="border-b border-line last:border-b-0">
            <td className="py-1.5 text-fg">{dayLabel(r.date)}</td>
            <td className="py-1.5 text-right tabular-nums text-fg">{r.bills}</td>
            <td className="py-1.5 text-right tabular-nums text-fg">{formatInr(r.totalMinor)}</td>
            <td className="py-1.5 text-right tabular-nums text-muted">{formatInr(r.returnsMinor)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function SalesTrend({ slug, range }: { slug: string; range: Range }) {
  const { data } = useSalesByDay(slug, range);
  const [isTable, setIsTable] = useState(false);
  const rows = data ?? [];
  const toggle = (
    <button type="button" onClick={() => setIsTable((v) => !v)} className="text-xs text-muted underline-offset-4 hover:text-fg hover:underline">
      {isTable ? "Show as chart" : "Show as table"}
    </button>
  );
  return (
    <Card as="section" title="Sales by day" description="Saved bills, after discounts, including GST." actions={toggle}>
      {rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">No sales in this period.</p>
      ) : isTable ? (
        <DayTable rows={rows} />
      ) : (
        <BarChart
          title="Sales by day"
          data={rows.map((r) => ({ label: dayLabel(r.date), value: r.totalMinor }))}
          formatValue={formatInr}
          formatTick={formatInrCompact}
        />
      )}
    </Card>
  );
}
