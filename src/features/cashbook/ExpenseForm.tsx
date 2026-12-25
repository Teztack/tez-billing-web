"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import type { ExpenseMode } from "@/api/account/expenses.api";
import { Button, Combobox, ErrorState, Modal, Segmented, TextInput, useToast } from "@/components/ui";
import { lastUsed, remember } from "@/hooks/use-remembered";
import { useAddExpense } from "@/hooks/use-cashbook";
import { ApiError } from "@/lib/api-client";
import { formatInr, parseRupees } from "@/lib/retail";
import { CATEGORIES, categoryLabel, MODES, todayIso } from "./cashbook-labels";

/* Record an expense (a dialog on Expenses): what for, how much, how it was paid. Cash ones come out of today's drawer. */

interface Fields {
  category: string;
  amount: string;
  mode: ExpenseMode;
  spentOn: string;
  description: string;
  reference: string;
}

const LAST = "expense.last";
/** A new expense starts with the last category and payment mode used on this computer. */
const fresh = (): Fields => ({
  category: "tea_snacks",
  mode: "cash",
  ...lastUsed<Partial<Fields>>(LAST, {}),
  amount: "",
  spentOn: todayIso(),
  description: "",
  reference: "",
});

function amountOf(text: string): number | null {
  const paise = parseRupees(text);
  return paise !== null && paise > 0 ? paise : null;
}

export function ExpenseDialog({ slug, isOpen, onClose }: { slug: string; isOpen: boolean; onClose: () => void }) {
  const add = useAddExpense(slug);
  const toast = useToast();
  const formId = useId();
  const [fields, setFields] = useState<Fields>(fresh);
  useEffect(() => {
    if (isOpen) setFields(fresh());
  }, [isOpen]);
  const set =
    <K extends keyof Fields>(key: K) =>
    (value: Fields[K]) =>
      setFields((f) => ({ ...f, [key]: value }));
  const paise = amountOf(fields.amount);
  const problem = fields.amount.trim() && paise === null ? "Type an amount in rupees, e.g. 150" : undefined;

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (paise === null) return;
    const input = {
      category: fields.category,
      amountMinor: paise,
      mode: fields.mode,
      spentOn: fields.spentOn,
      description: fields.description.trim() || undefined,
      reference: fields.reference.trim() || undefined,
    };
    add.mutate(input, {
      onSuccess: () => {
        remember(LAST, { category: fields.category, mode: fields.mode });
        toast(`Recorded ${categoryLabel(fields.category)} · ${formatInr(paise)}`);
        setFields(fresh());
        onClose();
      },
    });
  }

  const error = add.error instanceof ApiError ? add.error : null;
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record an expense"
      description="Cash expenses come out of the day's drawer."
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} isDisabled={paise === null} isLoading={add.isPending}>
            {add.isPending ? "Saving…" : "Record expense"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-4" aria-label="Record an expense" noValidate>
        <Combobox label="Category" value={fields.category} options={CATEGORIES} onChange={set("category")} />
        <TextInput label="Amount (₹)" inputMode="decimal" value={fields.amount} onChange={set("amount")} error={problem} placeholder="0.00" />
        <div className="flex flex-col gap-1.5">
          <span aria-hidden className="text-sm font-medium text-fg">
            Paid by
          </span>
          <Segmented label="Paid by" options={MODES} value={fields.mode} onChange={set("mode")} />
        </div>
        <TextInput label="Date" type="date" value={fields.spentOn} onChange={set("spentOn")} />
        <TextInput label="What for (optional)" value={fields.description} onChange={set("description")} placeholder="e.g. Tea for staff" />
        {fields.mode === "cash" ? null : (
          <TextInput label="Reference (optional)" value={fields.reference} onChange={set("reference")} placeholder="UTR, card slip no." />
        )}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
      </form>
    </Modal>
  );
}
