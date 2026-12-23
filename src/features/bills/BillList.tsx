"use client";

import type { BillSummary } from "@/api/retail.types";
import { BillsIcon, PlusIcon } from "@/assets/icons";
import {
  Badge,
  EmptyState,
  ErrorState,
  LinkButton,
  PageHeader,
  Pagination,
  Segmented,
  StatusBadge,
  Table,
  TableCell,
  TableLink,
  TableRow,
  TableSkeleton,
  type TableColumn,
} from "@/components/ui";
import { useBills } from "@/hooks/use-billing";
import { useUrlState } from "@/hooks/use-url-state";
import { billSource } from "@/features/shared/search-sources";
import { SuggestSearch } from "@/features/shared/SuggestSearch";
import { useState } from "react";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";

/*
  Every bill, newest first, filterable by status — or the bills that need an owner's look (a phone billing
  offline gave a discount or udhar past a limit). A table, paged; the filter and page live in the URL.
*/

type Filter = "final" | "held" | "cancelled" | "all" | "review";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "final", label: "Saved" },
  { value: "held", label: "Held" },
  { value: "cancelled", label: "Cancelled" },
  { value: "all", label: "All" },
  { value: "review", label: "Needs review" },
];

const STATUS_LABEL: Record<string, string> = { final: "Saved", held: "Held", cancelled: "Cancelled" };
const STATUS_TONE: Record<string, string> = { final: "active", held: "waiting", cancelled: "closed" };
const DEFAULTS = { status: "final", page: "1" };
const COLUMNS: TableColumn[] = [
  { label: "Bill" },
  { label: "Date" },
  { label: "Counter", isWide: true },
  { label: "Status" },
  { label: "Total", isNumeric: true },
];

const whenText = (b: BillSummary) => new Date(b.finalizedAt ?? b.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function Flags({ bill }: { bill: BillSummary }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <StatusBadge status={STATUS_TONE[bill.status] ?? bill.status} label={STATUS_LABEL[bill.status] ?? bill.status} />
      {bill.isReviewNeeded ? <Badge tone="warning">Needs review</Badge> : null}
      {bill.isImported ? <Badge>Imported</Badge> : null}
    </span>
  );
}

function BillRow({ bill }: { bill: BillSummary }) {
  return (
    <TableRow>
      <TableCell>
        <TableLink href={`/bills/${bill.id}`}>{bill.invoiceNumber ?? "Held bill"}</TableLink>
        {bill.deviceId ? <span className="block text-xs text-subtle">Billed offline</span> : null}
      </TableCell>
      <TableCell isMuted className="whitespace-nowrap">
        {whenText(bill)}
      </TableCell>
      <TableCell isMuted isWide>
        {bill.counter}
      </TableCell>
      <TableCell>
        <Flags bill={bill} />
      </TableCell>
      <TableCell isNumeric className="font-medium">
        {formatInr(bill.totalMinor)}
      </TableCell>
    </TableRow>
  );
}

function Empty({ status }: { status: Filter }) {
  if (status === "review") {
    return (
      <EmptyState title="Nothing to review" icon={BillsIcon}>
        Bills from phones billing offline with a discount or udhar past a limit appear here.
      </EmptyState>
    );
  }
  const label = FILTERS.find((f) => f.value === status)?.label.toLowerCase() ?? "";
  return (
    <EmptyState
      title={status === "all" ? "No bills yet" : `No ${label} bills`}
      icon={BillsIcon}
      action={
        <LinkButton href="/pos" variant="primary" icon={PlusIcon}>
          New bill
        </LinkButton>
      }
    >
      Bills you save at the counter appear here, newest first.
    </EmptyState>
  );
}

function Results({ query, status, onPage }: { query: ReturnType<typeof useBills>; status: Filter; onPage: (p: number) => void }) {
  const { data, error, isPending } = query;
  if (isPending) return <TableSkeleton caption="Bills" columns={COLUMNS} />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  if (data.data.length === 0) return <Empty status={status} />;
  return (
    <Table caption="Bills" columns={COLUMNS} footer={<Pagination label="Bills" info={data.page} onPage={onPage} />}>
      {data.data.map((b) => (
        <BillRow key={b.id} bill={b} />
      ))}
    </Table>
  );
}

/** Find a bill by its number or the customer's phone: matches open as you type. */
function BillSearch({ slug }: { slug: string }) {
  const [text, setText] = useState("");
  return (
    <SuggestSearch
      slug={slug}
      source={billSource}
      className="min-w-56 flex-1"
      label="Find a bill"
      value={text}
      onChange={setText}
      placeholder="Bill number or customer phone"
    />
  );
}

export function BillList({ slug }: { slug: string }) {
  const url = useUrlState(DEFAULTS);
  const status = url.get("status") as Filter;
  const page = Math.max(1, Number(url.get("page")) || 1);
  const isReview = status === "review";
  const bills = useBills(slug, { status: status === "all" || isReview ? undefined : status, isReviewNeeded: isReview, page });
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Bills"
        description="Every invoice, newest first. Open one to reprint, send or cancel it."
        actions={
          <LinkButton href="/pos" variant="primary" icon={PlusIcon}>
            New bill
          </LinkButton>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <BillSearch slug={slug} />
        <Segmented label="Show" options={FILTERS} value={status} onChange={(next) => url.set({ status: next, page: "1" })} />
      </div>
      <Results query={bills} status={status} onPage={(p) => url.set({ page: String(p) })} />
    </div>
  );
}
