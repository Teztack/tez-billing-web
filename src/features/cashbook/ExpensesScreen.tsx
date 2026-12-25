"use client";

import { useState, type ReactNode } from "react";
import type { Expense } from "@/api/account/expenses.api";
import { ExpensesIcon, PlusIcon } from "@/assets/icons";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Segmented,
  StatTile,
  Table,
  TableCell,
  TableRow,
  TableSkeleton,
  TextInput,
  useToast,
} from "@/components/ui";
import { useMe } from "@/hooks/use-billing";
import { useExpenses, useVoidExpense } from "@/hooks/use-cashbook";
import { ApiError } from "@/lib/api-client";
import { canManage, formatInr } from "@/lib/retail";
import { categoryLabel, dateText, modeLabel, periodRange, type Period } from "./cashbook-labels";
import { useUrlDialog, useUrlState } from "@/hooks/use-url-state";
import { ExpenseDialog } from "./ExpenseForm";

/*
  Expenses: what the shop spent, by period, with the total, as a paged table. "Record expense" opens a dialog
  (?new=1). Owners and managers can void a mistake with a reason (asked first); voided expenses stay visible,
  struck through.
*/

const PERIODS: Array<{ value: Period; label: string }> = [
  { value: "month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "all", label: "All" },
];
const MIN_REASON = 3;
const DEFAULTS = { period: "month", page: "1" };
const COLUMNS = [{ label: "Date" }, { label: "What" }, { label: "Paid by" }, { label: "Amount", isNumeric: true }];

function VoidDialog({ slug, expense, onClose }: { slug: string; expense: Expense | null; onClose: () => void }) {
  const voiding = useVoidExpense(slug);
  const toast = useToast();
  const [reason, setReason] = useState("");
  return (
    <ConfirmDialog
      isOpen={expense !== null}
      onClose={onClose}
      title={expense ? `Void ${categoryLabel(expense.category)} · ${formatInr(expense.amountMinor)}?` : ""}
      description={expense ? `Spent on ${dateText(expense.spentOn)}. It stays on the list, struck through.` : undefined}
      confirmLabel="Void expense"
      isConfirmDisabled={reason.trim().length < MIN_REASON}
      isLoading={voiding.isPending}
      error={voiding.error?.message}
      onConfirm={() =>
        expense &&
        voiding.mutate(
          { id: expense.id, reason: reason.trim() },
          {
            onSuccess: () => {
              setReason("");
              onClose();
              toast("Expense voided");
            },
          },
        )
      }
    >
      <TextInput label="Reason" value={reason} onChange={setReason} placeholder="e.g. Entered twice" />
    </ConfirmDialog>
  );
}

function ExpenseRows({ rows, canVoid, onVoid, footer }: { rows: Expense[]; canVoid: boolean; onVoid: (e: Expense) => void; footer: ReactNode }) {
  const columns = [...COLUMNS, ...(canVoid ? [{ label: "Void", isLabelHidden: true }] : [])];
  return (
    <Table caption="Expenses" columns={columns} footer={footer}>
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

function ExpenseResults({ slug, period, page, onPage, onNew }: { slug: string; period: Period; page: number; onPage: (p: number) => void; onNew: () => void }) {
  const me = useMe(slug);
  const canVoid = canManage(me.data?.role);
  const [voiding, setVoiding] = useState<Expense | null>(null);
  const { data, error, isPending } = useExpenses(slug, { ...periodRange(period), includeVoided: true, page });
  if (isPending) return <TableSkeleton caption="Expenses" columns={COLUMNS} />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  if (data.data.length === 0) {
    return (
      <EmptyState
        title="No expenses in this period"
        icon={ExpensesIcon}
        action={
          <Button icon={PlusIcon} onPress={onNew}>
            Record expense
          </Button>
        }
      >
        Record rent, salaries, tea, transport and other spending.
      </EmptyState>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile icon={ExpensesIcon} label="Spent in this period" value={formatInr(data.totalMinor)} detail="Voided ones not counted" />
        <StatTile label="Entries" value={String(data.page.totalCount)} />
      </div>
      <VoidDialog slug={slug} expense={voiding} onClose={() => setVoiding(null)} />
      <ExpenseRows rows={data.data} canVoid={canVoid} onVoid={setVoiding} footer={<Pagination label="Expenses" info={data.page} onPage={onPage} />} />
    </div>
  );
}

export function ExpensesScreen({ slug }: { slug: string }) {
  const url = useUrlState(DEFAULTS);
  const dialog = useUrlDialog("new");
  const period: Period = PERIODS.find((p) => p.value === url.get("period"))?.value ?? "month";
  const page = Math.max(1, Number(url.get("page")) || 1);
  return (
    <div>
      <PageHeader
        title="Expenses"
        description="What the shop spends: rent, salaries, tea, transport and the rest."
        actions={
          <Button icon={PlusIcon} onPress={dialog.open}>
            Record expense
          </Button>
        }
      />
      <ExpenseDialog slug={slug} isOpen={dialog.isOpen} onClose={dialog.close} />
      <div className="flex flex-col gap-5">
        <Segmented label="Period" options={PERIODS} value={period} onChange={(next) => url.set({ period: next, page: "1" })} />
        <ExpenseResults slug={slug} period={period} page={page} onPage={(p) => url.set({ page: String(p) })} onNew={dialog.open} />
      </div>
    </div>
  );
}
