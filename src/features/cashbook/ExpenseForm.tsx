"use client";

import { useState, type FormEvent } from "react";
import type { ExpenseMode } from "@/api/account/expenses.api";
import { Button, Card, ErrorState, Segmented, Select, SuccessNotice, TextInput } from "@/components/ui";
import { useAddExpense } from "@/hooks/use-cashbook";
import { ApiError } from "@/lib/api-client";
import { formatInr, parseRupees } from "@/lib/retail";
import { CATEGORIES, categoryLabel, MODES, todayIso } from "./cashbook-labels";

/* Record an expense: what for, how much, how it was paid. Cash ones come out of today's drawer. */

interface Fields {
  category: string;
  amount: string;
  mode: ExpenseMode;
  spentOn: string;
  description: string;
  reference: string;
}

const fresh = (): Fields => ({ category: "tea_snacks", amount: "", mode: "cash", spentOn: todayIso(), description: "", reference: "" });

function amountOf(text: string): number | null {
  const paise = parseRupees(text);
  return paise !== null && paise > 0 ? paise : null;
}

export function ExpenseForm({ slug }: { slug: string }) {
  const add = useAddExpense(slug);
  const [fields, setFields] = useState<Fields>(fresh);
  const [saved, setSaved] = useState<string | null>(null);
  const set =
    <K extends keyof Fields>(key: K) =>
    (value: Fields[K]) => {
      setFields((f) => ({ ...f, [key]: value }));
      setSaved(null);
    };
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
        setSaved(`${categoryLabel(fields.category)} · ${formatInr(paise)}`);
        setFields(fresh());
      },
    });
  }

  const error = add.error instanceof ApiError ? add.error : null;
  return (
    <Card as="section" title="Record an expense" description="Cash expenses come out of the day's drawer.">
      <form onSubmit={onSubmit} className="flex flex-col gap-4" aria-label="Record an expense" noValidate>
        <Select label="Category" value={fields.category} onChange={set("category")}>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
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
        {saved ? <SuccessNotice>Recorded {saved}.</SuccessNotice> : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
        <Button type="submit" isFullWidth isDisabled={paise === null} isLoading={add.isPending}>
          {add.isPending ? "Saving…" : "Record expense"}
        </Button>
      </form>
    </Card>
  );
}
