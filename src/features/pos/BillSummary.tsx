"use client";

import { useState } from "react";
import type { Discount, Quote } from "@/api/retail.types";
import { formatInr, formatPercent, parsePercent, parseRupees, percentText, rupeesText } from "@/lib/retail";

/*
  Totals as the invoice will show them: gross, discount, taxable value, CGST/SGST
  (or IGST), round-off and the amount to collect. The bill discount is % or ₹.
*/

function Row({ label, value, isStrong }: { label: string; value: string; isStrong?: boolean }) {
  return (
    <div className={["flex justify-between", isStrong ? "text-lg font-semibold text-fg" : "text-muted"].join(" ")}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function BillDiscountInput({ initial, onChange }: { initial?: Discount; onChange: (discount?: Discount) => void }) {
  const [kind, setKind] = useState<Discount["kind"]>(initial?.kind ?? "percent");
  const [text, setText] = useState(() => {
    if (!initial) return "";
    return initial.kind === "percent" ? percentText(initial.value) : rupeesText(initial.value);
  });
  function apply(nextKind: Discount["kind"], nextText: string) {
    setKind(nextKind);
    setText(nextText);
    if (!nextText.trim()) return onChange(undefined);
    const value = nextKind === "percent" ? parsePercent(nextText) : parseRupees(nextText);
    if (value !== null) onChange(value > 0 ? { kind: nextKind, value } : undefined);
  }
  return (
    <fieldset className="flex items-end gap-2">
      <legend className="mb-1 text-sm font-medium text-fg">Bill discount</legend>
      <label className="flex-1">
        <span className="sr-only">Bill discount amount</span>
        <input
          value={text}
          onChange={(e) => apply(kind, e.target.value)}
          inputMode="decimal"
          className="min-h-11 w-full rounded-card border border-line bg-surface px-3 text-fg"
        />
      </label>
      <label>
        <span className="sr-only">Discount type</span>
        <select
          value={kind}
          onChange={(e) => apply(e.target.value as Discount["kind"], text)}
          className="min-h-11 rounded-card border border-line bg-surface px-2 text-fg"
        >
          <option value="percent">%</option>
          <option value="flat">₹</option>
        </select>
      </label>
    </fieldset>
  );
}

interface BillSummaryProps {
  quote?: Quote;
  billDiscount?: Discount;
  onBillDiscount: (discount?: Discount) => void;
}

export function BillSummary({ quote, billDiscount, onBillDiscount }: BillSummaryProps) {
  const isInterState = (quote?.igstMinor ?? 0) > 0;
  return (
    <section aria-label="Bill totals" className="flex flex-col gap-3">
      <BillDiscountInput initial={billDiscount} onChange={onBillDiscount} />
      {quote ? (
        <dl className="flex flex-col gap-1 text-sm">
          <Row label="Items value" value={formatInr(quote.grossMinor)} />
          {quote.discountMinor > 0 ? <Row label={`Discount (${formatPercent(quote.discountBp)})`} value={`− ${formatInr(quote.discountMinor)}`} /> : null}
          <Row label="Taxable value" value={formatInr(quote.taxableMinor)} />
          {isInterState ? (
            <Row label="IGST" value={formatInr(quote.igstMinor)} />
          ) : (
            <>
              <Row label="CGST" value={formatInr(quote.cgstMinor)} />
              <Row label="SGST" value={formatInr(quote.sgstMinor)} />
            </>
          )}
          {quote.roundOffMinor !== 0 ? <Row label="Round off" value={formatInr(quote.roundOffMinor)} /> : null}
          <Row label="To collect" value={formatInr(quote.totalMinor)} isStrong />
          <p className="text-xs text-muted">Prices are GST {quote.pricingMode}.</p>
        </dl>
      ) : null}
      {quote?.needsApproval ? (
        <p role="alert" className="rounded-card border border-danger p-2 text-sm text-danger">
          This discount is above your limit: a manager must enter their PIN to save the bill.
        </p>
      ) : null}
    </section>
  );
}
