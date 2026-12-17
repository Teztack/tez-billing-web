"use client";

import { useState } from "react";
import type { Range, TopBy } from "@/api/admin/reports.api";
import { BarList } from "@/components/charts/BarList";
import { Card, Segmented, Table, TableCell, TableRow } from "@/components/ui";
import { useDiscounts, usePayments, useReturnReasons, useTopItems } from "@/hooks/use-reports";
import { paymentLabel, reasonLabel } from "@/lib/labels";
import { formatInr } from "@/lib/retail";

/* Ranked breakdowns as bar lists (each is also its table view), and discounts by cashier. */

const Empty = ({ text }: { text: string }) => <p className="py-6 text-center text-sm text-muted">{text}</p>;

export function PaymentsCard({ slug, range }: { slug: string; range: Range }) {
  const rows = usePayments(slug, range).data ?? [];
  return (
    <Card as="section" title="Payment modes" description="How the money came in.">
      {rows.length === 0 ? (
        <Empty text="No payments in this period." />
      ) : (
        <BarList
          caption="Payments by mode"
          rows={rows.map((r) => ({
            key: r.mode,
            label: paymentLabel(r.mode),
            value: r.amountMinor,
            display: formatInr(r.amountMinor),
            detail: `${r.payments} payments`,
          }))}
        />
      )}
    </Card>
  );
}

const BY: Array<{ value: TopBy; label: string }> = [
  { value: "style", label: "Style" },
  { value: "category", label: "Category" },
  { value: "size", label: "Size" },
  { value: "color", label: "Colour" },
];

export function TopItemsCard({ slug, range }: { slug: string; range: Range }) {
  const [by, setBy] = useState<TopBy>("style");
  const rows = useTopItems(slug, range, by).data ?? [];
  const tabs = <Segmented label="Best sellers by" size="sm" options={BY} value={by} onChange={setBy} />;
  return (
    <Card as="section" title="Best sellers" description="By pieces sold, with margin." actions={tabs}>
      {rows.length === 0 ? (
        <Empty text="Nothing sold in this period." />
      ) : (
        <BarList
          caption={`Best sellers by ${by}`}
          rows={rows.map((r) => ({
            key: r.label,
            label: r.label,
            value: r.qty,
            display: `${r.qty} pcs · ${formatInr(r.totalMinor)}`,
            detail: `Margin ${formatInr(r.marginMinor)}`,
          }))}
        />
      )}
    </Card>
  );
}

export function ReturnsCard({ slug, range }: { slug: string; range: Range }) {
  const rows = useReturnReasons(slug, range).data ?? [];
  return (
    <Card as="section" title="Returns by reason" description="What to fix: sizes, quality, or expectations.">
      {rows.length === 0 ? (
        <Empty text="No returns in this period." />
      ) : (
        <BarList
          caption="Returns by reason"
          rows={rows.map((r) => ({ key: r.reason, label: reasonLabel(r.reason), value: r.returns, display: `${r.returns} · ${formatInr(r.totalMinor)}` }))}
        />
      )}
    </Card>
  );
}

const DISCOUNT_COLUMNS = [
  { label: "Cashier" },
  { label: "Bills", isNumeric: true },
  { label: "With discount", isNumeric: true },
  { label: "Discount", isNumeric: true },
  { label: "Approvals", isNumeric: true },
];

export function DiscountsCard({ slug, range }: { slug: string; range: Range }) {
  const rows = useDiscounts(slug, range).data ?? [];
  return (
    <Card as="section" title="Discounts by cashier" description="Who gave how much, and how often a manager approved.">
      {rows.length === 0 ? (
        <Empty text="No bills in this period." />
      ) : (
        <Table caption="Discounts by cashier" columns={DISCOUNT_COLUMNS} isBare>
          {rows.map((r) => (
            <TableRow key={r.userId}>
              <TableCell>{r.name}</TableCell>
              <TableCell isNumeric>{r.bills}</TableCell>
              <TableCell isNumeric>{r.discountedBills}</TableCell>
              <TableCell isNumeric>{formatInr(r.discountMinor)}</TableCell>
              <TableCell isNumeric>{r.approvals}</TableCell>
            </TableRow>
          ))}
        </Table>
      )}
    </Card>
  );
}
