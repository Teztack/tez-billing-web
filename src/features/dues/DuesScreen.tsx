"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { CustomerDue, DuesSummary, OpenCreditNote, SupplierBillDue } from "@/api/admin/dues.api";
import { ReturnsIcon, SuppliersIcon, Users, WalletIcon } from "@/assets/icons";
import { EmptyState, ErrorState, PageHeader, Pagination, Skeleton, StatTile, Table, TableCell, TableRow, TableSkeleton, Tabs } from "@/components/ui";
import { useCustomerDues, useDuesSummary, useOpenCreditNotes, useSupplierDues } from "@/hooks/use-dues";
import { useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api-client";
import { pageOfRows } from "@/lib/paging";
import { formatInr } from "@/lib/retail";
import { dateText, dueText, owedText } from "./dues-labels";

/*
  Dues: money customers owe the store (who to chase first), money the store owes suppliers (which bills
  to pay first) and credit-note balances customers can still spend — with how old each amount is. Each is a
  tab with a paged table; the tab and page live in the URL.
*/

type View = "customers" | "suppliers" | "credit-notes";

const VIEWS: Array<{ value: View; label: string }> = [
  { value: "customers", label: "Customers to chase" },
  { value: "suppliers", label: "Bills to pay" },
  { value: "credit-notes", label: "Open credit notes" },
];
const DEFAULTS = { tab: "customers", page: "1" };

type Paged = { page: number; onPage: (p: number) => void };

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

function CustomerRows({ rows: all, page, onPage }: { rows: CustomerDue[] } & Paged) {
  if (all.length === 0) return <EmptyState title="Nobody owes you money" icon={WalletIcon} />;
  const { rows, info } = pageOfRows(all, page);
  return (
    <Table caption="Customers who owe, longest-owed first" columns={AGE_COLUMNS} footer={<Pagination label="Customers who owe" info={info} onPage={onPage} />}>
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

function BillRows({ rows: all, page, onPage }: { rows: SupplierBillDue[] } & Paged) {
  if (all.length === 0) return <EmptyState title="No unpaid supplier bills" icon={SuppliersIcon} />;
  const { rows, info } = pageOfRows(all, page);
  return (
    <Table caption="Unpaid supplier bills, most overdue first" columns={BILL_COLUMNS} footer={<Pagination label="Unpaid bills" info={info} onPage={onPage} />}>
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

function NoteRows({ rows: all, page, onPage }: { rows: OpenCreditNote[] } & Paged) {
  if (all.length === 0) return <EmptyState title="No credit notes with a balance" icon={ReturnsIcon} />;
  const { rows, info } = pageOfRows(all, page);
  return (
    <Table
      caption="Credit notes customers can still spend"
      columns={NOTE_COLUMNS}
      footer={<Pagination label="Open credit notes" info={info} onPage={onPage} />}
    >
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

function Loading<T>({
  query,
  loading,
  children,
}: {
  query: { isPending: boolean; error: Error | null; data?: T };
  loading: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <>{loading}</>;
  if (query.error || query.data === undefined) {
    return <ErrorState message={query.error?.message ?? "Not found"} requestId={query.error instanceof ApiError ? query.error.requestId : undefined} />;
  }
  return <>{children(query.data)}</>;
}

function ViewBody({ slug, view, page, onPage }: { slug: string; view: View } & Paged) {
  const customers = useCustomerDues(slug);
  const bills = useSupplierDues(slug);
  const notes = useOpenCreditNotes(slug);
  if (view === "customers") {
    return (
      <Loading query={customers} loading={<TableSkeleton caption="Customers who owe" columns={AGE_COLUMNS} />}>
        {(rows) => <CustomerRows rows={rows} page={page} onPage={onPage} />}
      </Loading>
    );
  }
  if (view === "suppliers") {
    return (
      <Loading query={bills} loading={<TableSkeleton caption="Unpaid supplier bills" columns={BILL_COLUMNS} />}>
        {(rows) => <BillRows rows={rows} page={page} onPage={onPage} />}
      </Loading>
    );
  }
  return (
    <Loading query={notes} loading={<TableSkeleton caption="Open credit notes" columns={NOTE_COLUMNS} />}>
      {(rows) => <NoteRows rows={rows} page={page} onPage={onPage} />}
    </Loading>
  );
}

const TILES_LOADING = (
  <div className="grid gap-4 md:grid-cols-3" aria-busy="true">
    {[0, 1, 2].map((i) => (
      <Skeleton key={i} className="h-28 rounded-card" />
    ))}
  </div>
);

export function DuesScreen({ slug }: { slug: string }) {
  const summary = useDuesSummary(slug);
  const url = useUrlState(DEFAULTS);
  const view: View = VIEWS.find((v) => v.value === url.get("tab"))?.value ?? "customers";
  const page = Math.max(1, Number(url.get("page")) || 1);
  return (
    <div>
      <PageHeader title="Dues" description="What customers owe you, what you owe suppliers, and how long it has been." />
      <div className="flex flex-col gap-6">
        <Loading query={summary} loading={TILES_LOADING}>
          {(data) => <Tiles summary={data} />}
        </Loading>
        <Tabs label="Dues" current={view} tabs={VIEWS.map((v) => ({ key: v.value, label: v.label, href: `?tab=${v.value}` }))} />
        <ViewBody slug={slug} view={view} page={page} onPage={(p) => url.set({ page: String(p) })} />
      </div>
    </div>
  );
}
