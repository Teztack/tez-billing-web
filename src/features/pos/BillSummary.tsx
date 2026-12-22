"use client";

import { useState } from "react";
import type { Discount, Quote } from "@/api/retail.types";
import { AlertIcon } from "@/assets/icons";
import { Button, inputClass, TextInput } from "@/components/ui";
import { formatInr, formatPercent, parsePercent, parseRupees, percentText, rupeesText } from "@/lib/retail";

/*
  The bill discount (% or ₹), a coupon code, the bill offer that applies (ADR-0010), and the approval
  notice when a discount given by hand is above the cashier's limit (offers never need approval). The
  totals themselves are on the live invoice preview.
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

function CouponInput({ applied, problem, onApply }: { applied: string; problem: string | null; onApply: (code: string) => void }) {
  const [text, setText] = useState(applied);
  if (applied) {
    return (
      <div className="flex items-center justify-between gap-2 text-sm">
        <span>
          Coupon <span className="font-semibold">{applied}</span>
        </span>
        <Button variant="ghost" size="sm" onPress={() => onApply("")}>
          Remove
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-end gap-2">
        <TextInput className="flex-1" label="Coupon code" value={text} onChange={setText} placeholder="e.g. DIWALI10" />
        <Button variant="secondary" isDisabled={!text.trim()} onPress={() => onApply(text)}>
          Apply coupon
        </Button>
      </div>
      {problem ? <p className="text-sm font-medium text-danger">{problem}</p> : null}
    </div>
  );
}

interface BillSummaryProps {
  quote?: Quote;
  billDiscount?: Discount;
  onBillDiscount: (discount?: Discount) => void;
  couponCode: string;
  couponProblem: string | null;
  onCoupon: (code: string) => void;
}

export function BillSummary({ quote, billDiscount, onBillDiscount, couponCode, couponProblem, onCoupon }: BillSummaryProps) {
  return (
    <div className="flex flex-col gap-2">
      <BillDiscountInput initial={billDiscount} onChange={onBillDiscount} />
      <CouponInput key={couponCode} applied={couponCode} problem={couponProblem} onApply={onCoupon} />
      {quote?.billOffer ? (
        <p className="text-sm font-medium text-fg">
          Offer on the bill: {quote.billOffer.offerName} · −{formatInr(quote.billOffer.discountMinor)}
        </p>
      ) : null}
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
