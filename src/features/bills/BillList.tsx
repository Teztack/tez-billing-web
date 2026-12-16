"use client";

import Link from "next/link";
import { useState } from "react";
import type { BillSummary } from "@/api/retail.types";
import type { PageInfo } from "@/api/types";
import { EmptyState, ErrorState, Spinner } from "@/components/ui";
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
        <tr className="border-b border-line text-left text-muted">
          <th className="py-2">Invoice</th>
          <th className="py-2">When</th>
          <th className="py-2">Counter</th>
          <th className="py-2">Status</th>
          <th className="py-2 text-right">Total</th>
        </tr>
      </thead>
      <tbody>
        {bills.map((b) => (
          <tr key={b.id} className="border-b border-line">
            <td className="py-2">
              <Link href={`/bills/${b.id}`} className="text-fg underline">
                {b.invoiceNumber ?? "Held bill"}
              </Link>
            </td>
            <td className="py-2 text-muted">{whenText(b)}</td>
            <td className="py-2 text-muted">{b.counter}</td>
            <td className="py-2 text-muted">{STATUS_LABEL[b.status] ?? b.status}</td>
            <td className="py-2 text-right text-fg">{formatInr(b.totalMinor)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Pager({ page, info, onPage }: { page: number; info: PageInfo; onPage: (page: number) => void }) {
  if (info.totalPages <= 1) return null;
  const buttonClass = "rounded-card border border-line px-3 py-1 text-fg disabled:cursor-not-allowed disabled:border-dashed";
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
    <label className="flex items-center gap-2 text-fg">
      Show
      <select value={status} onChange={(e) => onChange(e.target.value)} className="min-h-11 rounded-card border border-line bg-surface px-2 text-fg">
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
  return (
    <section aria-labelledby="bills-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 id="bills-heading" className="text-2xl font-semibold text-fg">
          Bills
        </h1>
        <StatusFilter
          status={status}
          onChange={(next) => {
            setStatus(next);
            setPage(1);
          }}
        />
      </div>
      {isPending ? <Spinner label="Loading bills" /> : null}
      {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
      {data ? <BillTable bills={data.data} /> : null}
      {data ? <Pager page={page} info={data.page} onPage={setPage} /> : null}
    </section>
  );
}
