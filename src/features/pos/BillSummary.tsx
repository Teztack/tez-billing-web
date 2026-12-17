"use client";

import { useState } from "react";
import type { Discount, Quote } from "@/api/retail.types";
import { AlertIcon } from "@/assets/icons";
import { inputClass } from "@/components/ui";
import { formatPercent, parsePercent, parseRupees, percentText, rupeesText } from "@/lib/retail";

/*
  The bill discount (% or ₹) and the approval notice when it is above the
  cashier's limit. The totals themselves are on the live invoice preview.
*/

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
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-fg">Bill discount</legend>
      <div className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Bill discount amount</span>
          <input value={text} onChange={(e) => apply(kind, e.target.value)} inputMode="decimal" placeholder="0" className={inputClass} />
        </label>
        <label>
          <span className="sr-only">Discount type</span>
          <select value={kind} onChange={(e) => apply(e.target.value as Discount["kind"], text)} className={`${inputClass} w-20`}>
            <option value="percent">%</option>
            <option value="flat">₹</option>
          </select>
        </label>
      </div>
    </fieldset>
  );
}

interface BillSummaryProps {
  quote?: Quote;
  billDiscount?: Discount;
  onBillDiscount: (discount?: Discount) => void;
}

export function BillSummary({ quote, billDiscount, onBillDiscount }: BillSummaryProps) {
  return (
    <div className="flex flex-col gap-2">
      <BillDiscountInput initial={billDiscount} onChange={onBillDiscount} />
      {quote && quote.discountMinor > 0 ? (
        <p className="text-xs text-subtle tabular-nums">Total discount on this bill: {formatPercent(quote.discountBp)}</p>
      ) : null}
      {quote?.needsApproval ? (
        <p role="alert" className="flex gap-2 rounded-control border border-line-strong bg-warning-soft p-3 text-sm font-medium text-warning">
          <AlertIcon aria-hidden className="mt-0.5 size-4" />
          This discount is above your limit: a manager enters their PIN below to save the bill.
        </p>
      ) : null}
    </div>
  );
}
