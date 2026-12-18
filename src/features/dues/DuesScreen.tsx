"use client";

import Link from "next/link";
import { useState } from "react";
import type { CustomerDue, DuesSummary, OpenCreditNote, SupplierBillDue } from "@/api/admin/dues.api";
import { ReturnsIcon, SuppliersIcon, Users, WalletIcon } from "@/assets/icons";
import { EmptyState, ErrorState, PageHeader, Segmented, Spinner, StatTile, Table, TableCell, TableRow } from "@/components/ui";
import { useCustomerDues, useDuesSummary, useOpenCreditNotes, useSupplierDues } from "@/hooks/use-dues";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import { dateText, dueText, owedText } from "./dues-labels";

/*
  Dues: money customers owe the store (who to chase first), money the store owes suppliers (which bills
  to pay first) and credit-note balances customers can still spend — with how old each amount is.
*/

type View = "customers" | "suppliers" | "credit-notes";

const VIEWS: Array<{ value: View; label: string }> = [
  { value: "customers", label: "Customers to chase" },
  { value: "suppliers", label: "Bills to pay" },
  { value: "credit-notes", label: "Open credit notes" },
];

const linkClass = "font-medium text-fg underline-offset-4 hover:underline";
const AGE_COLUMNS = [
  { label: "Customer" },
  { label: "Owes", isNumeric: true },
  { label: "Owed for" },
  { label: "0–30 days", isNumeric: true },
  { label: "31–60", isNumeric: true },
  { label: "61–90", isNumeric: true },
  { label: "90+", isNumeric: true },
];
const BILL_COLUMNS = [{ label: "Supplier" }, { label: "Bill" }, { label: "Due" }, { label: "When" }, { label: "Left to pay", isNumeric: true }];
const NOTE_COLUMNS = [{ label: "Credit note" }, { label: "Customer" }, { label: "Issued" }, { label: "Balance", isNumeric: true }];

const amountOrDash = (paise: number) => (paise > 0 ? formatInr(paise) : "—");

function Tiles({ summary }: { summary: DuesSummary }) {
  const overdue = summary.payable.billsMinor - summary.payable.buckets.not_due;
  const old = summary.receivable.buckets["61-90"] + summary.receivable.buckets["90+"];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <StatTile
        icon={Users}
        label="Customers owe you"
        value={formatInr(summary.receivable.totalMinor)}
        detail={`${summary.receivable.customers} customers · ${formatInr(old)} older than 60 days`}
      />
      <StatTile
        icon={SuppliersIcon}
        label="You owe suppliers"
        value={formatInr(summary.payable.totalMinor)}
        detail={`${formatInr(overdue)} of bills overdue`}
      />
      <StatTile
        icon={ReturnsIcon}
        label="Open credit notes"
        value={formatInr(summary.creditNotes.totalMinor)}
        detail={`${summary.creditNotes.count} customers can still spend`}
      />
    </div>
  );
}

function CustomerRows({ rows }: { rows: CustomerDue[] }) {
  if (rows.length === 0) return <EmptyState title="Nobody owes you money" icon={WalletIcon} />;
  return (
    <Table caption="Customers who owe, longest-owed first" columns={AGE_COLUMNS}>
      {rows.map((r) => (
        <TableRow key={r.customerId}>
          <TableCell>
            <Link href={`/customers/${r.customerId}`} className={linkClass}>
              {r.name || r.phone}
            </Link>
            {r.name ? <span className="block text-xs text-subtle">{r.phone}</span> : null}
          </TableCell>
          <TableCell isNumeric className="font-semibold">
            {formatInr(r.dueMinor)}
          </TableCell>
          <TableCell isMuted className="whitespace-nowrap">
            {owedText(r.oldestDays)}
          </TableCell>
          <TableCell isNumeric>{amountOrDash(r.buckets["0-30"])}</TableCell>
          <TableCell isNumeric>{amountOrDash(r.buckets["31-60"])}</TableCell>
          <TableCell isNumeric>{amountOrDash(r.buckets["61-90"])}</TableCell>
          <TableCell isNumeric className={r.buckets["90+"] > 0 ? "font-semibold" : undefined}>
            {amountOrDash(r.buckets["90+"])}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

function BillRows({ rows }: { rows: SupplierBillDue[] }) {
  if (rows.length === 0) return <EmptyState title="No unpaid supplier bills" icon={SuppliersIcon} />;
  return (
    <Table caption="Unpaid supplier bills, most overdue first" columns={BILL_COLUMNS}>
      {rows.map((r) => (
        <TableRow key={r.purchaseId}>
          <TableCell>
            <Link href={`/suppliers/${r.supplierId}`} className={linkClass}>
              {r.supplierName}
            </Link>
          </TableCell>
          <TableCell>
            <Link href={`/purchases/${r.purchaseId}`} className={linkClass}>
              {r.supplierInvoiceNumber}
            </Link>
            <span className="block text-xs text-subtle">{r.number}</span>
          </TableCell>
          <TableCell isMuted className="whitespace-nowrap">
            {dateText(r.dueDate)}
          </TableCell>
          <TableCell className={r.daysPastDue > 0 ? "font-semibold" : "text-muted"}>{dueText(r.daysPastDue)}</TableCell>
          <TableCell isNumeric>{formatInr(r.outstandingMinor)}</TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

function NoteRows({ rows }: { rows: OpenCreditNote[] }) {
  if (rows.length === 0) return <EmptyState title="No credit notes with a balance" icon={ReturnsIcon} />;
  return (
    <Table caption="Credit notes customers can still spend" columns={NOTE_COLUMNS}>
      {rows.map((n) => (
        <TableRow key={n.id}>
          <TableCell className="font-medium">{n.number}</TableCell>
          <TableCell>
            {n.customerId ? (
              <Link href={`/customers/${n.customerId}`} className={linkClass}>
                {n.customerName || n.customerPhone}
              </Link>
            ) : (
              <span className="text-muted">Walk-in</span>
            )}
          </TableCell>
          <TableCell isMuted>{dateText(n.createdAt)}</TableCell>
          <TableCell isNumeric>{formatInr(n.balanceMinor)}</TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

function Loading<T>({ query, children }: { query: { isPending: boolean; error: Error | null; data?: T }; children: (data: T) => React.ReactNode }) {
  if (query.isPending) return <Spinner label="Loading" />;
  if (query.error || query.data === undefined) {
    return <ErrorState message={query.error?.message ?? "Not found"} requestId={query.error instanceof ApiError ? query.error.requestId : undefined} />;
  }
  return <>{children(query.data)}</>;
}

function ViewBody({ slug, view }: { slug: string; view: View }) {
  const customers = useCustomerDues(slug);
  const bills = useSupplierDues(slug);
  const notes = useOpenCreditNotes(slug);
  if (view === "customers") return <Loading query={customers}>{(rows) => <CustomerRows rows={rows} />}</Loading>;
  if (view === "suppliers") return <Loading query={bills}>{(rows) => <BillRows rows={rows} />}</Loading>;
  return <Loading query={notes}>{(rows) => <NoteRows rows={rows} />}</Loading>;
}

export function DuesScreen({ slug }: { slug: string }) {
  const summary = useDuesSummary(slug);
  const [view, setView] = useState<View>("customers");
  return (
    <div>
      <PageHeader title="Dues" description="What customers owe you, what you owe suppliers, and how long it has been." />
      <div className="flex flex-col gap-8">
        <Loading query={summary}>{(data) => <Tiles summary={data} />}</Loading>
        <Segmented label="Show" options={VIEWS} value={view} onChange={setView} />
        <ViewBody slug={slug} view={view} />
      </div>
    </div>
  );
}
