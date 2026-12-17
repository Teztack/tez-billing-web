"use client";

import { useState, type FormEvent } from "react";
import type { Supplier, SupplierPaymentMode } from "@/api/admin/purchases.api";
import { Button, Card, ErrorState, Segmented, SuccessNotice, TextInput } from "@/components/ui";
import { usePaySupplier } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { formatInr, parseRupees, rupeesText } from "@/lib/retail";
import { PAY_MODES } from "./purchase-labels";

/* Money paid to a supplier. Paying more than you owe is allowed: the extra is an advance. */

/** A positive amount in paise, or null. */
function validPaise(text: string): number | null {
  const paise = parseRupees(text);
  return paise !== null && paise > 0 ? paise : null;
}

export function PaySupplier({ slug, supplier }: { slug: string; supplier: Supplier }) {
  const pay = usePaySupplier(slug, supplier.id);
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<SupplierPaymentMode>("bank");
  const [reference, setReference] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [paid, setPaid] = useState<number | null>(null);
  const paise = validPaise(amount);
  const problem = amount.trim() && paise === null ? "Type an amount in rupees, e.g. 5000 or 4999.50" : undefined;

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (paise === null) return;
    pay.mutate(
      { amountMinor: paise, mode, reference: reference.trim() || undefined, idempotencyKey: key },
      {
        onSuccess: () => {
          setPaid(paise);
          setAmount("");
          setReference("");
          setKey(crypto.randomUUID());
        },
      },
    );
  }

  const error = pay.error instanceof ApiError ? pay.error : null;
  const due = supplier.balanceDueMinor;
  return (
    <Card as="section" title="Record a payment" description="Money you paid this supplier. More than you owe is kept as an advance.">
      <form onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Record a payment to the supplier" noValidate>
        <div className="flex flex-col gap-1.5">
          <span aria-hidden className="text-sm font-medium text-fg">
            Paid by
          </span>
          <Segmented label="Paid by" options={PAY_MODES} value={mode} onChange={setMode} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Amount (₹)"
            inputMode="decimal"
            value={amount}
            onChange={(v) => {
              setAmount(v);
              setPaid(null);
            }}
            placeholder={due > 0 ? rupeesText(due) : "0.00"}
            error={problem}
          />
          <TextInput label="Reference (optional)" value={reference} onChange={setReference} placeholder="UTR or cheque number" />
        </div>
        {paid !== null ? <SuccessNotice>Recorded {formatInr(paid)}. The balance and ledger are updated.</SuccessNotice> : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" isDisabled={!amount.trim() || Boolean(problem)} isLoading={pay.isPending}>
            {pay.isPending ? "Recording…" : "Record payment"}
          </Button>
          {due > 0 ? (
            <Button variant="ghost" onPress={() => setAmount(rupeesText(due))}>
              Fill the full {formatInr(due)}
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  );
}
