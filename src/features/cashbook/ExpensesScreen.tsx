"use client";

import { useState } from "react";
import type { Expense } from "@/api/account/expenses.api";
import { ExpensesIcon } from "@/assets/icons";
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Segmented, Spinner, Table, TableCell, TableRow, TextInput } from "@/components/ui";
import { useMe } from "@/hooks/use-billing";
import { useExpenses, useVoidExpense } from "@/hooks/use-cashbook";
import { ApiError } from "@/lib/api-client";
import { canManage, formatInr } from "@/lib/retail";
import { categoryLabel, dateText, modeLabel, periodRange, type Period } from "./cashbook-labels";
import { ExpenseForm } from "./ExpenseForm";

/*
  Expenses: what the shop spent, by period, with the total — and the form to record one beside it.
  Owners and managers can void a mistake with a reason; voided expenses stay visible, struck through.
*/

const PERIODS: Array<{ value: Period; label: string }> = [
  { value: "month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "all", label: "All" },
];
const MIN_REASON = 3;

function VoidPanel({ slug, expense, onDone }: { slug: string; expense: Expense; onDone: () => void }) {
  const voiding = useVoidExpense(slug);
  const [reason, setReason] = useState("");
  return (
    <Card
      as="section"
      title={`Void ${categoryLabel(expense.category)} · ${formatInr(expense.amountMinor)}?`}
      description={`Spent on ${dateText(expense.spentOn)}. It stays on the list, struck through.`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <TextInput className="flex-1" label="Reason" value={reason} onChange={setReason} error={voiding.error?.message} placeholder="e.g. Entered twice" />
        <div className="flex gap-2">
          <Button variant="secondary" onPress={onDone}>
            Keep it
          </Button>
          <Button
            variant="danger"
            isDisabled={reason.trim().length < MIN_REASON}
            isLoading={voiding.isPending}
            onPress={() => voiding.mutate({ id: expense.id, reason: reason.trim() }, { onSuccess: onDone })}
          >
            Void expense
          </Button>
        </div>
      </div>
    </Card>
  );
}

function ExpenseRows({ rows, canVoid, onVoid }: { rows: Expense[]; canVoid: boolean; onVoid: (e: Expense) => void }) {
  const columns = [
    { label: "Date" },
    { label: "What" },
    { label: "Paid by" },
    { label: "Amount", isNumeric: true },
    ...(canVoid ? [{ label: "Void", isLabelHidden: true }] : []),
  ];
  return (
    <Table caption="Expenses" columns={columns}>
      {rows.map((e) => (
        <TableRow key={e.id}>
          <TableCell isMuted className="whitespace-nowrap">
            {dateText(e.spentOn)}
          </TableCell>
          <TableCell>
            <span className={e.isVoided ? "text-subtle line-through" : "font-medium"}>{categoryLabel(e.category)}</span>
            {e.description ? <span className="block text-xs text-subtle">{e.description}</span> : null}
            {e.isVoided ? <Badge>Voided: {e.voidReason}</Badge> : null}
          </TableCell>
          <TableCell isMuted>{modeLabel(e.mode)}</TableCell>
          <TableCell isNumeric className={e.isVoided ? "text-subtle line-through" : undefined}>
            {formatInr(e.amountMinor)}
          </TableCell>
          {canVoid ? (
            <TableCell className="py-2">
              {e.isVoided ? null : (
                <Button variant="ghost" size="sm" onPress={() => onVoid(e)} label={`Void ${categoryLabel(e.category)} of ${dateText(e.spentOn)}`}>
                  Void
                </Button>
              )}
            </TableCell>
          ) : null}
        </TableRow>
      ))}
    </Table>
  );
}

function ExpenseResults({ slug, period }: { slug: string; period: Period }) {
  const me = useMe(slug);
  const canVoid = canManage(me.data?.role);
  const [voiding, setVoiding] = useState<Expense | null>(null);
  const { data, error, isPending } = useExpenses(slug, { ...periodRange(period), includeVoided: true });
  if (isPending) return <Spinner label="Loading expenses" />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  if (data.data.length === 0) {
    return (
      <EmptyState title="No expenses in this period" icon={ExpensesIcon}>
        Record rent, salaries, tea, transport and other spending with the form.
      </EmptyState>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Total <span className="text-lg font-semibold text-fg tabular-nums">{formatInr(data.totalMinor)}</span> (voided ones not counted)
      </p>
      {voiding ? <VoidPanel slug={slug} expense={voiding} onDone={() => setVoiding(null)} /> : null}
      <ExpenseRows rows={data.data} canVoid={canVoid} onVoid={setVoiding} />
    </div>
  );
}

export function ExpensesScreen({ slug }: { slug: string }) {
  const [period, setPeriod] = useState<Period>("month");
  return (
    <div>
      <PageHeader title="Expenses" description="What the shop spends: rent, salaries, tea, transport and the rest." />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-5">
          <Segmented label="Period" options={PERIODS} value={period} onChange={setPeriod} />
          <ExpenseResults slug={slug} period={period} />
        </div>
        <div className="lg:order-last">
          <ExpenseForm slug={slug} />
        </div>
      </div>
    </div>
  );
}
