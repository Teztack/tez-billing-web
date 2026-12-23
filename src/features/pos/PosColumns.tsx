"use client";

import { useState, type Dispatch, type ReactNode } from "react";
import type { Customer, LookupItem, Quote } from "@/api/retail.types";
import { BarcodeIcon, ChevronDown } from "@/assets/icons";
import { Card, EmptyState } from "@/components/ui";
import { ItemSearch } from "@/features/shared/ItemSearch";
import { BillSummary } from "./BillSummary";
import type { CartAction, CartState } from "./cart-state";
import { CartTable } from "./CartTable";
import { CustomerPanel } from "./CustomerPanel";
import { PaymentPanel } from "./PaymentPanel";
import { SaleDetailsButton } from "./PosDialogs";
import { QuickPay, type QuickMode } from "./QuickPay";
import { QuickPick, Suggestions } from "./Suggestions";
import type { CouponState } from "./use-coupon";
import type { PaymentEntry } from "./use-payment-entry";

/*
  The counter's two columns. Left: scan or search (with suggestions as you type), the best sellers as one-tap
  tiles, the bill, what goes with it and the customer by phone. Right (stays in view): discount, one-click
  payment, split payment, and hold / save & print.
*/

export interface ColumnProps {
  slug: string;
  cart: CartState;
  priced?: Quote;
  dispatch: Dispatch<CartAction>;
}

export function ItemsColumn({ slug, cart, priced, dispatch, known, onKnown }: ColumnProps & { known: Customer | null; onKnown: (c: Customer | null) => void }) {
  const add = (item: LookupItem) => dispatch({ type: "add", item });
  const onBill = cart.items.map((l) => l.item.id);
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Card as="section" title="Items" description="Scan a barcode, type to search, or tap a best seller. Scanning again adds one more.">
        <div className="flex flex-col gap-4">
          <ItemSearch slug={slug} onAdd={add} />
          {cart.items.length === 0 ? (
            <>
              <QuickPick slug={slug} onAdd={add} />
              <EmptyState title="No items yet" icon={BarcodeIcon}>
                Scan a barcode, search, or tap a best seller to start a bill.
              </EmptyState>
            </>
          ) : (
            <CartTable items={cart.items} priced={priced?.lines ?? []} dispatch={dispatch} />
          )}
          <Suggestions slug={slug} onBill={onBill} customer={known ? { id: known.id, name: known.name } : null} onAdd={add} />
        </div>
      </Card>
      <Card as="section" title="Customer" description="Optional for cash; needed for credit, WhatsApp bills and B2B invoices.">
        <div className="flex flex-col gap-4">
          <CustomerPanel
            slug={slug}
            phone={cart.customerPhone}
            name={cart.customerName}
            gstin={cart.customerGstin}
            onChange={(phone, name) => dispatch({ type: "customer", phone, name })}
            onGstin={(gstin) => dispatch({ type: "gstin", gstin })}
            address={cart.customerAddress ?? ""}
            onAddress={(address) => dispatch({ type: "address", address })}
            onKnown={onKnown}
          />
          <SaleDetailsButton slug={slug} cart={cart} dispatch={dispatch} />
        </div>
      </Card>
    </div>
  );
}

/** Split, credit, wallet and credit notes: folded away for the usual one-mode sale, open while in use or a PIN is needed. */
function SplitPayment({ isForced, children }: { isForced: boolean; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const isShown = isOpen || isForced;
  return (
    <div className="rounded-control border border-line">
      <button
        type="button"
        aria-expanded={isShown}
        onClick={() => setIsOpen(!isShown)}
        className="flex min-h-10 w-full items-center justify-between px-3 text-sm font-medium text-fg"
      >
        Split, credit or wallet
        <ChevronDown aria-hidden className={isShown ? "size-4 rotate-180 text-subtle transition-transform" : "size-4 text-subtle transition-transform"} />
      </button>
      {isShown ? <div className="border-t border-line p-3">{children}</div> : null}
    </div>
  );
}

export interface PayPanelProps extends ColumnProps {
  entry: PaymentEntry;
  discountKey: string;
  coupon: CouponState;
  isApprovalNeeded: boolean;
  quickPay: { isReady: boolean; isSaving: boolean; onPay: (mode: QuickMode) => void };
  actions: ReactNode;
}

export function PayPanel({ slug, cart, priced, entry, dispatch, discountKey, coupon, isApprovalNeeded, quickPay, actions }: PayPanelProps) {
  return (
    <aside aria-label="Discount and payment" className="flex min-w-0 flex-col lg:sticky lg:top-6 lg:self-start">
      <Card as="section" title="Discount and payment" description="One click for cash, UPI or card, or split it below.">
        <div className="flex flex-col gap-4">
          <BillSummary
            key={discountKey}
            quote={priced}
            billDiscount={cart.billDiscount}
            onBillDiscount={(discount) => dispatch({ type: "billDiscount", discount })}
            couponCode={cart.couponCode}
            couponProblem={coupon.problem}
            onCoupon={coupon.apply}
          />
          <QuickPay totalMinor={priced?.totalMinor ?? 0} {...quickPay} />
          <SplitPayment isForced={isApprovalNeeded || Boolean(entry.note.number) || entry.payments.some((p) => p.amountMinor > 0)}>
            <PaymentPanel slug={slug} entry={entry} needsApproval={isApprovalNeeded} />
          </SplitPayment>
          <div className="flex flex-wrap gap-2 border-t border-line pt-4 [&>*]:flex-1">{actions}</div>
        </div>
      </Card>
    </aside>
  );
}
