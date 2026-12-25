"use client";

import { getBill } from "@/api/account/billing.api";
import type { Bill, LookupItem } from "@/api/retail.types";
import { useState } from "react";
import { Button, Modal } from "@/components/ui";
import { HoldIcon } from "@/assets/icons";
import { useBills, useDiscardHeld } from "@/hooks/use-billing";
import { formatInr } from "@/lib/retail";
import type { CartState } from "./cart-state";

/*
  Bills parked at any counter. Resume loads one back into the cart (finalizing
  then replaces the held bill); Discard drops it.
*/

const customerOf = (bill: Bill) => ({
  customerPhone: bill.customer?.phone ?? "",
  customerName: bill.customer?.name ?? "",
  customerGstin: bill.customer?.gstin ?? "",
  customerAddress: bill.customer?.address ?? "",
});

/** A held bill's lines as cart items (the bill keeps the snapshot of each item). */
export function cartFromBill(bill: Bill): CartState {
  return {
    heldBillId: bill.id,
    couponCode: bill.couponCode ?? "",
    ...customerOf(bill),
    salespersonUserId: bill.salespersonUserId ?? undefined,
    notes: bill.notes,
    billDiscount: bill.billDiscountKind && bill.billDiscountValue !== null ? { kind: bill.billDiscountKind, value: bill.billDiscountValue } : undefined,
    // Lines without a catalog item (only on bills brought in from before Tezretail) can't go back into a cart
    items: bill.lines.flatMap((l) => {
      if (!l.variantId) return [];
      const item: LookupItem = {
        id: l.variantId,
        styleId: "",
        sku: l.sku,
        barcode: "",
        axes: l.axes,
        mrpMinor: l.mrpMinor,
        priceMinor: l.unitPriceMinor,
        styleCode: "",
        styleName: l.description.split(" · ")[0] ?? l.description,
        hsnCode: l.hsnCode,
        attributes: {},
        currency: bill.currency,
      };
      const discount = l.discountKind && l.discountValue !== null ? { kind: l.discountKind as "percent" | "flat", value: l.discountValue } : undefined;
      return [{ item, qty: l.qty, discount }];
    }),
  };
}

/** "Duplicate bill": the old bill's items, customer and discounts as a new cart that points back at it. */
export function duplicateOf(bill: Bill): CartState {
  return { ...cartFromBill(bill), heldBillId: undefined, sourceBillId: bill.id };
}

/** "Held bills (n)" in the counter's header: opens the parked bills in a sheet (nothing shows while none are held). */
export function HeldBills({ slug, onResume }: { slug: string; onResume: (state: CartState) => void }) {
  const { data } = useBills(slug, { status: "held" });
  const discard = useDiscardHeld(slug);
  const [isOpen, setIsOpen] = useState(false);
  const held = data?.data ?? [];
  if (held.length === 0) return null;

  async function resume(id: string) {
    onResume(cartFromBill(await getBill(slug, id)));
    discard.reset();
    setIsOpen(false);
  }

  return (
    <>
      <Button variant="secondary" icon={HoldIcon} onPress={() => setIsOpen(true)}>
        {`Held bills (${held.length})`}
      </Button>
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        side="right"
        size="md"
        title={`Held bills (${held.length})`}
        description="Parked at any counter: resume to finish, or discard."
      >
        <ul className="flex flex-col divide-y divide-line">
          {held.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
              <span className="flex min-w-0 items-center gap-2 text-fg">
                <HoldIcon aria-hidden className="size-4 text-subtle" />
                <span className="truncate">{b.counter}</span> · <span className="font-medium tabular-nums">{formatInr(b.totalMinor)}</span>
              </span>
              <span className="flex gap-2">
                <Button variant="secondary" size="sm" onPress={() => void resume(b.id)}>
                  Resume
                </Button>
                <Button variant="ghost" size="sm" onPress={() => discard.mutate(b.id)}>
                  Discard
                </Button>
              </span>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
