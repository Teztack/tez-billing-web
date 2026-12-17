"use client";

import Link from "next/link";
import { useState } from "react";
import type { BillSummary } from "@/api/retail.types";
import type { PageInfo } from "@/api/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, EmptyState, ErrorState, Spinner } from "@/components/ui";
import { inputClass } from "@/components/ui/TextInput";
import { useBills } from "@/hooks/use-billing";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";

/* Today's and past bills, newest first, filterable by status. */

const FILTERS = [
  { value: "final", label: "Saved" },
  { value: "held", label: "Held" },
  { value: "cancelled", label: "Cancelled" },
  { value: "", label: "All" },
];

const STATUS_LABEL: Record<string, string> = { final: "Saved", held: "Held", cancelled: "Cancelled" };

const whenText = (b: BillSummary) => new Date(b.finalizedAt ?? b.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function BillTable({ bills }: { bills: BillSummary[] }) {
  if (bills.length === 0) return <EmptyState title="No bills here yet" />;
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Bills</caption>
      <thead>
        <tr className="border-b border-line text-left text-xs text-muted">
          <th className="py-2 font-medium">Invoice</th>
          <th className="py-2 font-medium">When</th>
          <th className="py-2 font-medium">Counter</th>
          <th className="py-2 font-medium">Status</th>
          <th className="py-2 text-right font-medium">Total</th>
        </tr>
      </thead>
      <tbody>
        {bills.map((b) => (
          <tr key={b.id} className="border-b border-line last:border-b-0 hover:bg-surface-raised">
            <td className="py-2.5">
              <Link href={`/bills/${b.id}`} className="font-medium text-fg hover:underline">
                {b.invoiceNumber ?? "Held bill"}
              </Link>
            </td>
            <td className="py-2 text-muted">{whenText(b)}</td>
            <td className="py-2 text-muted">{b.counter}</td>
            <td className="py-2">
              <span className="rounded-full border border-line px-2 py-0.5 text-xs text-fg">{STATUS_LABEL[b.status] ?? b.status}</span>
            </td>
            <td className="py-2 text-right text-fg">{formatInr(b.totalMinor)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Pager({ page, info, onPage }: { page: number; info: PageInfo; onPage: (page: number) => void }) {
  if (info.totalPages <= 1) return null;
  const buttonClass =
    "rounded-lg border border-line bg-surface px-3 py-1 text-sm text-fg shadow-sm hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <nav aria-label="Pages" className="flex gap-2">
      <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className={buttonClass}>
        Previous
      </button>
      <span className="py-1 text-muted">
        Page {page} of {info.totalPages}
      </span>
      <button type="button" disabled={page >= info.totalPages} onClick={() => onPage(page + 1)} className={buttonClass}>
        Next
      </button>
    </nav>
  );
}

function StatusFilter({ status, onChange }: { status: string; onChange: (status: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      Show
      <select value={status} onChange={(e) => onChange(e.target.value)} className={`${inputClass} w-36`}>
        {FILTERS.map((f) => (
          <option key={f.label} value={f.value}>
            {f.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function BillList({ slug }: { slug: string }) {
  const [status, setStatus] = useState("final");
  const [page, setPage] = useState(1);
  const { data, error, isPending } = useBills(slug, { status: status || undefined, page });
  const filter = (
    <StatusFilter
      status={status}
      onChange={(next) => {
        setStatus(next);
        setPage(1);
      }}
    />
  );
  return (
    <section aria-labelledby="bills-heading">
      <PageHeader
        titleId="bills-heading"
        title="Bills"
        description="Every invoice, newest first. Open one to reprint or cancel it."
        crumbs={[{ label: "Bills" }]}
        actions={filter}
      />
      <Card>
        <div className="flex flex-col gap-4">
          {isPending ? <Spinner label="Loading bills" /> : null}
          {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
          {data ? <BillTable bills={data.data} /> : null}
          {data ? <Pager page={page} info={data.page} onPage={setPage} /> : null}
        </div>
      </Card>
    </section>
  );
}
