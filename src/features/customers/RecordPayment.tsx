"use client";

import { useState, type FormEvent } from "react";
import type { CreditPaymentMode, Customer } from "@/api/retail.types";
import { Button, Card, ErrorState, Segmented, SuccessNotice, TextInput } from "@/components/ui";
import { useReceivePayment } from "@/hooks/use-customers";
import { ApiError } from "@/lib/api-client";
import { formatInr, parseRupees, rupeesText } from "@/lib/retail";

/* Money a customer pays back against their credit: amount (up to what they owe), how, and a reference. */

const MODES: Array<{ value: CreditPaymentMode; label: string }> = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
];

function amountProblem(text: string, dueMinor: number): string | undefined {
  if (!text.trim()) return undefined;
  const paise = parseRupees(text);
  if (paise === null || paise <= 0) return "Type an amount in rupees, e.g. 500 or 499.50";
  return paise > dueMinor ? `That is more than they owe (${formatInr(dueMinor)})` : undefined;
}

export function RecordPayment({ slug, customer }: { slug: string; customer: Customer }) {
  const receive = useReceivePayment(slug, customer.id);
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<CreditPaymentMode>("cash");
  const [reference, setReference] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [received, setReceived] = useState<number | null>(null);
  const problem = amountProblem(amount, customer.creditDueMinor);
  const paise = parseRupees(amount);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (problem || paise === null || paise <= 0) return;
    receive.mutate(
      { amountMinor: paise, mode, reference: reference.trim() || undefined, idempotencyKey: key },
      {
        onSuccess: () => {
          setReceived(paise);
          setAmount("");
          setReference("");
          setKey(crypto.randomUUID());
        },
      },
    );
  }

  const error = receive.error instanceof ApiError ? receive.error : null;
  return (
    <Card as="section" title="Record a payment" description="Money the customer pays back against their credit.">
      <form onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Record a payment" noValidate>
        <div className="flex flex-col gap-1.5">
          <span aria-hidden className="text-sm font-medium text-fg">
            Paid by
          </span>
          <Segmented label="Paid by" options={MODES} value={mode} onChange={setMode} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Amount (₹)"
            inputMode="decimal"
            value={amount}
            onChange={(v) => {
              setAmount(v);
              setReceived(null);
            }}
            placeholder={rupeesText(customer.creditDueMinor)}
            error={problem}
          />
          <TextInput label="Reference (optional)" value={reference} onChange={setReference} placeholder="UPI ref, card slip no." />
        </div>
        {received !== null ? <SuccessNotice>Recorded {formatInr(received)}. The balance and ledger are updated.</SuccessNotice> : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" isDisabled={!amount.trim() || Boolean(problem)} isLoading={receive.isPending}>
            {receive.isPending ? "Recording…" : "Record payment"}
          </Button>
          <Button variant="ghost" onPress={() => setAmount(rupeesText(customer.creditDueMinor))}>
            Fill the full {formatInr(customer.creditDueMinor)}
          </Button>
        </div>
      </form>
    </Card>
  );
}
