"use client";

import { useState } from "react";
import type { Range, TopBy } from "@/api/admin/reports.api";
import { BarList } from "@/components/charts/BarList";
import { Card } from "@/components/ui";
import { useDiscounts, usePayments, useReturnReasons, useTopItems } from "@/hooks/use-reports";
import { cn } from "@/lib/cn";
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
  const tabs = (
    <div role="group" aria-label="Best sellers by" className="inline-flex rounded-lg border border-line p-0.5">
      {BY.map((b) => (
        <button
          key={b.value}
          type="button"
          aria-pressed={by === b.value}
          onClick={() => setBy(b.value)}
          className={cn("rounded-md px-2 py-1 text-xs", by === b.value ? "bg-accent text-accent-fg" : "text-muted hover:text-fg")}
        >
          {b.label}
        </button>
      ))}
    </div>
  );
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

export function DiscountsCard({ slug, range }: { slug: string; range: Range }) {
  const rows = useDiscounts(slug, range).data ?? [];
  return (
    <Card as="section" title="Discounts by cashier" description="Who gave how much, and how often a manager approved.">
      {rows.length === 0 ? (
        <Empty text="No bills in this period." />
      ) : (
        <table className="w-full text-sm">
          <caption className="sr-only">Discounts by cashier</caption>
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-1.5 font-medium">Cashier</th>
              <th className="py-1.5 text-right font-medium">Bills</th>
              <th className="py-1.5 text-right font-medium">With discount</th>
              <th className="py-1.5 text-right font-medium">Discount</th>
              <th className="py-1.5 text-right font-medium">Approvals</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.userId} className="border-b border-line last:border-b-0">
                <td className="py-1.5 text-fg">{r.name}</td>
                <td className="py-1.5 text-right tabular-nums text-fg">{r.bills}</td>
                <td className="py-1.5 text-right tabular-nums text-fg">{r.discountedBills}</td>
                <td className="py-1.5 text-right tabular-nums text-fg">{formatInr(r.discountMinor)}</td>
                <td className="py-1.5 text-right tabular-nums text-fg">{r.approvals}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
