"use client";

import { useId, useState, type FormEvent } from "react";
import type { PurchaseSummary, Supplier, SupplierPaymentMode } from "@/api/admin/purchases.api";
import { Button, Checkbox, ErrorState, Modal, Segmented, TextInput, useToast } from "@/components/ui";
import { usePaySupplier, usePurchases } from "@/hooks/use-purchases";
import { useRemembered } from "@/hooks/use-remembered";
import { ApiError } from "@/lib/api-client";
import { formatInr, parseRupees, rupeesText } from "@/lib/retail";
import { settlePlan, tickedTotal, type SettleChoice } from "./pay-plan";
import { dateText, PAY_MODES } from "./purchase-labels";

/*
  Money paid to a supplier, and which bills it settles: the oldest due first, only the ones ticked, or
  none (kept on account). Paying more than you owe is allowed: the extra is an advance. A dialog on the
  supplier page; it closes with a toast once recorded.
*/

const CHOICES: Array<{ value: SettleChoice; label: string }> = [
  { value: "oldest", label: "Oldest bills first" },
  { value: "chosen", label: "Choose bills" },
  { value: "account", label: "On account" },
];

/** A positive amount in paise, or null. */
function validPaise(text: string): number | null {
  const paise = parseRupees(text);
  return paise !== null && paise > 0 ? paise : null;
}

const amountProblem = (text: string, paise: number | null) => (text.trim() && paise === null ? "Type an amount in rupees, e.g. 5000 or 4999.50" : undefined);

function BillPicker({ bills, ticked, onToggle }: { bills: PurchaseSummary[]; ticked: ReadonlySet<string>; onToggle: (id: string) => void }) {
  if (bills.length === 0) return <p className="text-sm text-muted">No unpaid bills: the payment stays on account.</p>;
  return (
    <ul className="flex flex-col gap-2" aria-label="Unpaid bills">
      {bills.map((b) => (
        <li key={b.id}>
          <Checkbox
            label={`${b.supplierInvoiceNumber} · ${formatInr(b.outstandingMinor)} left`}
            hint={`${b.number} · due ${dateText(b.dueDate)}`}
            isChecked={ticked.has(b.id)}
            onChange={() => onToggle(b.id)}
          />
        </li>
      ))}
    </ul>
  );
}

function usePayForm() {
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useRemembered<SupplierPaymentMode>("supplier-payment.mode", "bank");
  const [reference, setReference] = useState("");
  const [choice, setChoice] = useState<SettleChoice>("oldest");
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [key, setKey] = useState(() => crypto.randomUUID());
  const toggle = (id: string) =>
    setTicked((t) => {
      const next = new Set(t);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const reset = () => {
    setAmount("");
    setReference("");
    setTicked(new Set());
    setKey(crypto.randomUUID());
  };
  return { amount, setAmount, mode, setMode, reference, setReference, choice, setChoice, ticked, toggle, key, reset };
}

function PayFooter({
  formId,
  onFill,
  onClose,
  isReady,
  isPending,
}: {
  formId: string;
  onFill?: () => void;
  onClose: () => void;
  isReady: boolean;
  isPending: boolean;
}) {
  return (
    <>
      {onFill ? (
        <Button variant="ghost" onPress={onFill} className="mr-auto">
          Fill the ticked bills
        </Button>
      ) : null}
      <Button variant="secondary" onPress={onClose}>
        Cancel
      </Button>
      <Button type="submit" form={formId} isDisabled={!isReady} isLoading={isPending}>
        {isPending ? "Recording…" : "Record payment"}
      </Button>
    </>
  );
}

/** "Fill the ticked bills": only while choosing bills and some are ticked. */
const fillFor = (form: ReturnType<typeof usePayForm>, bills: PurchaseSummary[]) =>
  form.choice === "chosen" && form.ticked.size > 0 ? () => form.setAmount(rupeesText(tickedTotal(bills, form.ticked))) : undefined;

export function PaySupplierDialog({ slug, supplier, isOpen, onClose }: { slug: string; supplier: Supplier; isOpen: boolean; onClose: () => void }) {
  const pay = usePaySupplier(slug, supplier.id);
  const toast = useToast();
  const formId = useId();
  const open = usePurchases(slug, { supplierId: supplier.id, isOpen: true });
  const form = usePayForm();
  const bills = open.data?.data ?? [];
  const paise = validPaise(form.amount);
  const problem = amountProblem(form.amount, paise);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (paise === null) return;
    const settle = settlePlan(paise, form.choice, bills, form.ticked);
    pay.mutate(
      { amountMinor: paise, mode: form.mode, reference: form.reference.trim() || undefined, settle, idempotencyKey: form.key },
      {
        onSuccess: () => {
          form.reset();
          onClose();
          toast(`Recorded ${formatInr(paise)} paid to ${supplier.name}`);
        },
      },
    );
  }

  const error = pay.error instanceof ApiError ? pay.error : null;
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record a payment"
      description="Money you paid this supplier, and the bills it settles."
      size="lg"
      footer={<PayFooter formId={formId} onFill={fillFor(form, bills)} onClose={onClose} isReady={paise !== null} isPending={pay.isPending} />}
    >
      <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Record a payment to the supplier" noValidate>
        <Segmented label="Paid by" options={PAY_MODES} value={form.mode} onChange={form.setMode} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Amount (₹)"
            inputMode="decimal"
            value={form.amount}
            onChange={form.setAmount}
            placeholder={supplier.balanceDueMinor > 0 ? rupeesText(supplier.balanceDueMinor) : "0.00"}
            error={problem}
          />
          <TextInput label="Reference (optional)" value={form.reference} onChange={form.setReference} placeholder="UTR or cheque number" />
        </div>
        <Segmented label="Settles" options={CHOICES} value={form.choice} onChange={form.setChoice} />
        {form.choice === "chosen" ? <BillPicker bills={bills} ticked={form.ticked} onToggle={form.toggle} /> : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
      </form>
    </Modal>
  );
}
