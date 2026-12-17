"use client";

import { useState } from "react";
import type { Range } from "@/api/admin/reports.api";
import { BarChart } from "@/components/charts/BarChart";
import { BillsIcon, ReportsIcon, ReturnsIcon, StockIcon, WalletIcon } from "@/assets/icons";
import { Button, Card, Skeleton, StatTile, Table, TableCell, TableRow } from "@/components/ui";
import { useSalesByDay, useSummary } from "@/hooks/use-reports";
import { formatInr, formatInrCompact } from "@/lib/retail";

/* The headline numbers, then sales by day (a single-series column chart with a table view). */

const PERCENT = 100;

const marginText = (margin: number, taxable: number) => (taxable > 0 ? `${((margin / taxable) * PERCENT).toFixed(1)}% of taxable value` : "");

export function SummaryTiles({ slug, range }: { slug: string; range: Range }) {
  const { data: s } = useSummary(slug, range);
  if (!s) return <Skeleton className="h-28 rounded-card" />;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <StatTile
        className="sm:col-span-2 lg:col-span-1 lg:row-span-2"
        isHero
        icon={ReportsIcon}
        label="Net sales"
        value={formatInr(s.netSalesMinor)}
        detail={`${formatInr(s.totalMinor)} sold − ${formatInr(s.returnsMinor)} returned`}
      />
      <StatTile icon={BillsIcon} label="Bills" value={String(s.bills)} detail={`Average ${formatInr(s.averageBillMinor)}`} />
      <StatTile icon={StockIcon} label="Pieces sold" value={String(s.piecesSold)} detail={`Discounts ${formatInr(s.discountMinor)}`} />
      <StatTile icon={WalletIcon} label="Margin" value={formatInr(s.marginMinor)} detail={marginText(s.marginMinor, s.taxableMinor)} />
      <StatTile icon={ReturnsIcon} label="Returns" value={String(s.returns)} detail={`GST collected ${formatInr(s.taxMinor)}`} />
    </div>
  );
}

const DAY_COLUMNS = [{ label: "Day" }, { label: "Bills", isNumeric: true }, { label: "Sales", isNumeric: true }, { label: "Returns", isNumeric: true }];

const dayLabel = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

function DayTable({ rows }: { rows: Array<{ date: string; bills: number; totalMinor: number; returnsMinor: number }> }) {
  return (
    <Table caption="Sales by day" columns={DAY_COLUMNS} isBare>
      {rows.map((r) => (
        <TableRow key={r.date}>
          <TableCell>{dayLabel(r.date)}</TableCell>
          <TableCell isNumeric>{r.bills}</TableCell>
          <TableCell isNumeric>{formatInr(r.totalMinor)}</TableCell>
          <TableCell isNumeric isMuted>
            {formatInr(r.returnsMinor)}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

export function SalesTrend({ slug, range }: { slug: string; range: Range }) {
  const { data } = useSalesByDay(slug, range);
  const [isTable, setIsTable] = useState(false);
  const rows = data ?? [];
  const toggle = (
    <Button variant="ghost" size="sm" onPress={() => setIsTable((v) => !v)}>
      {isTable ? "Show as chart" : "Show as table"}
    </Button>
  );
  return (
    <Card as="section" title="Sales by day" description="Saved bills, after discounts, including GST." actions={toggle}>
      {rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">No sales in this period. Pick a longer period above.</p>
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
