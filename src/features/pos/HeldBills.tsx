"use client";

import { getBill } from "@/api/account/billing.api";
import type { Bill, LookupItem } from "@/api/retail.types";
import { Button } from "@/components/ui";
import { useBills, useDiscardHeld } from "@/hooks/use-billing";
import { formatInr } from "@/lib/retail";
import type { CartState } from "./cart-state";

/*
  Bills parked at any counter. Resume loads one back into the cart (finalizing
  then replaces the held bill); Discard drops it.
*/

/** A held bill's lines as cart items (the bill keeps the snapshot of each item). */
export function cartFromBill(bill: Bill): CartState {
  return {
    heldBillId: bill.id,
    customerPhone: bill.customer?.phone ?? "",
    customerName: bill.customer?.name ?? "",
    notes: bill.notes,
    billDiscount: bill.billDiscountKind && bill.billDiscountValue !== null ? { kind: bill.billDiscountKind, value: bill.billDiscountValue } : undefined,
    items: bill.lines.map((l) => {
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
      return { item, qty: l.qty, discount };
    }),
  };
}

export function HeldBills({ slug, onResume }: { slug: string; onResume: (state: CartState) => void }) {
  const { data } = useBills(slug, { status: "held" });
  const discard = useDiscardHeld(slug);
  const held = data?.data ?? [];
  if (held.length === 0) return null;

  async function resume(id: string) {
    onResume(cartFromBill(await getBill(slug, id)));
    discard.reset();
  }

  return (
    <section aria-labelledby="held-heading" className="rounded-card border border-line p-3">
      <h2 id="held-heading" className="mb-2 font-medium text-fg">
        Held bills ({held.length})
      </h2>
      <ul className="flex flex-col gap-2">
        {held.map((b) => (
          <li key={b.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="text-fg">
              {b.counter} · {formatInr(b.totalMinor)}
            </span>
            <span className="flex gap-2">
              <Button variant="secondary" onPress={() => void resume(b.id)}>
                Resume
              </Button>
              <Button variant="secondary" onPress={() => discard.mutate(b.id)}>
                Discard
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
