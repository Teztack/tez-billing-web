"use client";

import { useEffect, useState } from "react";
import { getBill } from "@/api/account/billing.api";
import { Copy } from "@/assets/icons";
import { Button } from "@/components/ui";
import type { CartState } from "./cart-state";
import { duplicateOf } from "./HeldBills";

/*
  "Duplicate bill": /pos?duplicate=<bill id> starts a new bill with that bill's items, customer and
  discounts. The new bill gets its own number; the old one is untouched (cancel it from its page if needed).
*/

export function useDuplicate(slug: string, billId: string | undefined, onLoad: (state: CartState) => void) {
  const [number, setNumber] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    if (!billId) return;
    let isCurrent = true;
    getBill(slug, billId)
      .then((bill) => {
        if (!isCurrent) return;
        onLoad(duplicateOf(bill));
        setNumber(bill.invoiceNumber ?? "a held bill");
      })
      .catch((err: unknown) => isCurrent && setError(err instanceof Error ? err : new Error("Couldn't load the bill to copy")));
    return () => {
      isCurrent = false;
    };
    // Load once per bill id; onLoad is a fresh closure every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, billId]);
  return { number, error };
}

/** Shown while the cart is a copy of another bill (number is null otherwise). */
export function DuplicateNotice({ number, onClear }: { number: string | null; onClear: () => void }) {
  if (!number) return null;
  return (
    <div
      role="status"
      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface-raised p-4 text-sm shadow-card"
    >
      <p className="flex items-center gap-2 text-fg">
        <Copy aria-hidden className="size-4 text-subtle" />A copy of {number}. Change anything, then save it as a new bill.
      </p>
      <Button variant="ghost" size="sm" onPress={onClear}>
        Start over
      </Button>
    </div>
  );
}
