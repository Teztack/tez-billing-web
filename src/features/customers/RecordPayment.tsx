"use client";

import { useId, useState, type FormEvent } from "react";
import type { ReceivedPayment } from "@/api/account/billing.api";
import type { CreditPaymentMode, Customer } from "@/api/retail.types";
import { PrintIcon } from "@/assets/icons";
import { Button, Checkbox, ErrorState, LinkButton, Modal, Segmented, SuccessNotice, TextInput } from "@/components/ui";
import { useReceivePayment } from "@/hooks/use-customers";
import { useRemembered } from "@/hooks/use-remembered";
import { ApiError } from "@/lib/api-client";
import { formatInr, parseRupees, rupeesText } from "@/lib/retail";

/*
  Money a customer pays: back against what they owe, or ahead (an advance) for later bills. More than they
  owe has to be ticked as an advance, so a typo does not become one. Each payment gets a receipt to print.
  A dialog on the customer page; it stays open after recording to offer the receipt.
*/

const MODES: Array<{ value: CreditPaymentMode; label: string }> = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
];

export function amountProblem(text: string, dueMinor: number, isAdvance: boolean): string | undefined {
  if (!text.trim()) return undefined;
  const paise = parseRupees(text);
  if (paise === null || paise <= 0) return "Type an amount in rupees, e.g. 500 or 499.50";
  if (paise > Math.max(0, dueMinor) && !isAdvance) return `More than they owe (${formatInr(Math.max(0, dueMinor))}): tick “Keep the rest as an advance”`;
  return undefined;
}

function Received({ customerId, payment }: { customerId: string; payment: ReceivedPayment }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <SuccessNotice>
        Recorded {formatInr(payment.amountMinor)}
        {payment.receiptNumber ? ` · receipt ${payment.receiptNumber}` : ""}.
      </SuccessNotice>
      <LinkButton href={`/customers/${customerId}/receipts/${payment.id}`} variant="secondary" size="sm" icon={PrintIcon}>
        Print receipt
      </LinkButton>
    </div>
  );
}

export function RecordPaymentDialog({ slug, customer, isOpen, onClose }: { slug: string; customer: Customer; isOpen: boolean; onClose: () => void }) {
  const formId = useId();
  const receive = useReceivePayment(slug, customer.id);
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useRemembered<CreditPaymentMode>("customer-payment.mode", "cash");
  const [reference, setReference] = useState("");
  const [isAdvance, setIsAdvance] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [received, setReceived] = useState<ReceivedPayment | null>(null);
  const due = Math.max(0, customer.creditDueMinor);
  const problem = amountProblem(amount, customer.creditDueMinor, isAdvance);
  const paise = parseRupees(amount);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (problem || paise === null || paise <= 0) return;
    receive.mutate(
      { amountMinor: paise, mode, reference: reference.trim() || undefined, isAdvance: paise > due ? true : undefined, idempotencyKey: key },
      {
        onSuccess: (result) => {
          setReceived(result.payment);
          setAmount("");
          setReference("");
          setIsAdvance(false);
          setKey(crypto.randomUUID());
        },
      },
    );
  }

  const error = receive.error instanceof ApiError ? receive.error : null;
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record a payment"
      description={
        due > 0 ? `Owes ${formatInr(due)}. Money the customer pays back, or ahead for later bills.` : "Money the customer pays ahead, for later bills."
      }
      footer={
        <>
          {due > 0 ? (
            <Button variant="ghost" onPress={() => setAmount(rupeesText(due))} className="mr-auto">
              Fill the full {formatInr(due)}
            </Button>
          ) : null}
          <Button variant="secondary" onPress={onClose}>
            {received ? "Done" : "Cancel"}
          </Button>
          <Button type="submit" form={formId} isDisabled={!amount.trim() || Boolean(problem)} isLoading={receive.isPending}>
            {receive.isPending ? "Recording…" : "Record payment"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Record a payment" noValidate>
        <Segmented label="Paid by" options={MODES} value={mode} onChange={setMode} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Amount (₹)"
            inputMode="decimal"
            value={amount}
            onChange={(v) => {
              setAmount(v);
              setReceived(null);
            }}
            placeholder={due > 0 ? rupeesText(due) : "0.00"}
            error={problem}
          />
          <TextInput label="Reference (optional)" value={reference} onChange={setReference} placeholder="UPI ref, card slip no." />
        </div>
        <Checkbox label="Keep the rest as an advance" hint="When they pay more than they owe" isChecked={isAdvance} onChange={setIsAdvance} />
        {received ? <Received customerId={customer.id} payment={received} /> : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
      </form>
    </Modal>
  );
}
