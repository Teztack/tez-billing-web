"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { PurchaseSummary } from "@/api/admin/purchases.api";
import { PlusIcon, SearchIcon, PurchasesIcon } from "@/assets/icons";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Segmented,
  Table,
  TableCell,
  TableLink,
  TableRow,
  TableSkeleton,
  type TableColumn,
} from "@/components/ui";
import { usePurchases } from "@/hooks/use-purchases";
import { useUrlState } from "@/hooks/use-url-state";
import { purchaseSource } from "@/features/shared/search-sources";
import { SuggestSearch } from "@/features/shared/SuggestSearch";
import { PurchaseEntrySheet } from "./PurchaseEntry";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import { dateText } from "./purchase-labels";

/*
  Purchases: supplier bills entered, newest bill first. Search by our entry number or the supplier's
  invoice number; filter by status, or by one supplier (from the supplier's page). A paged table; "New purchase"
  opens the entry as a sheet (?new=1, with ?supplier= to pick the supplier).
*/

const DEFAULTS = { q: "", status: "all", supplierId: "", page: "1", new: "", supplier: "" };
const COLUMNS: TableColumn[] = [
  { label: "Supplier's bill" },
  { label: "Entry", isWide: true },
  { label: "Billed" },
  { label: "Left to pay", isNumeric: true, isWide: true },
  { label: "Total", isNumeric: true },
];
const SEARCH_DELAY_MS = 300;
const STATUS = [
  { value: "all", label: "All" },
  { value: "unpaid", label: "Unpaid" },
  { value: "overdue", label: "Overdue" },
  { value: "cancelled", label: "Cancelled" },
] as const;

type Status = (typeof STATUS)[number]["value"];

function PurchaseRow({ p }: { p: PurchaseSummary }) {
  const isCancelled = p.status === "cancelled";
  return (
    <TableRow>
      <TableCell>
        <TableLink href={`/purchases/${p.id}`}>{p.supplierName}</TableLink>
        <span className="block text-xs text-subtle">
          {p.supplierInvoiceNumber}
          {isCancelled ? " · cancelled" : ""}
        </span>
      </TableCell>
      <TableCell isMuted isWide className="whitespace-nowrap">
        {p.number}
      </TableCell>
      <TableCell isMuted className="whitespace-nowrap">
        {dateText(p.supplierInvoiceDate)}
      </TableCell>
      <TableCell isNumeric isWide>
        {p.outstandingMinor > 0 ? (
          <span>
            {formatInr(p.outstandingMinor)}
            <span className="block text-xs text-subtle">due {dateText(p.dueDate)}</span>
          </span>
        ) : (
          <Badge>{isCancelled ? "Cancelled" : "Paid"}</Badge>
        )}
      </TableCell>
      <TableCell isNumeric className={isCancelled ? "text-subtle line-through" : "font-semibold"}>
        {formatInr(p.totalMinor)}
      </TableCell>
    </TableRow>
  );
}

function PurchaseRows({ rows, footer }: { rows: PurchaseSummary[]; footer: ReactNode }) {
  return (
    <Table caption="Purchases" columns={COLUMNS} footer={footer}>
      {rows.map((p) => (
        <PurchaseRow key={p.id} p={p} />
      ))}
    </Table>
  );
}

function useSearch(initial: string, onSearch: (q: string) => void) {
  const [text, setText] = useState(initial);
  useEffect(() => {
    if (text === initial) return;
    const timer = setTimeout(() => onSearch(text.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // onSearch changes identity with the URL; the text is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return [text, setText] as const;
}

function Results({ rows, q, footer, onNew }: { rows: PurchaseSummary[]; q: string; footer: ReactNode; onNew: () => void }) {
  if (rows.length > 0) return <PurchaseRows rows={rows} footer={footer} />;
  if (q) {
    return (
      <EmptyState title={`No purchase matches “${q}”`} icon={SearchIcon}>
        Search by our entry number (PUR/…) or the supplier&apos;s invoice number.
      </EmptyState>
    );
  }
  return (
    <EmptyState
      title="No purchases yet"
      icon={PurchasesIcon}
      action={
        <Button icon={PlusIcon} onPress={onNew}>
          Enter a purchase
        </Button>
      }
    >
      Enter each supplier bill here: stock goes up, costs update and the supplier&apos;s balance grows.
    </EmptyState>
  );
}

/** The header changes when the list is one supplier's purchases (opened from their page). */
function Header({ supplierId, supplierName, onNew }: { supplierId: string; supplierName?: string; onNew: () => void }) {
  const action = (
    <Button icon={PlusIcon} onPress={onNew}>
      New purchase
    </Button>
  );
  if (!supplierId) return <PageHeader title="Purchases" description="Supplier bills you entered: stock in, costs and what you owe." actions={action} />;
  const name = supplierName ?? "Supplier";
  return <PageHeader title="Purchases" description={`Bills from ${name}.`} back={{ href: `/suppliers/${supplierId}`, label: name }} actions={action} />;
}

function useFilters() {
  const url = useUrlState(DEFAULTS);
  const status: Status = STATUS.find((s) => s.value === url.get("status"))?.value ?? "all";
  return { url, q: url.get("q"), supplierId: url.get("supplierId"), status, page: Math.max(1, Number(url.get("page")) || 1) };
}

export function PurchaseList({ slug }: { slug: string }) {
  const { url, q, supplierId, status, page } = useFilters();
  const [text, setText] = useSearch(q, (next) => url.set({ q: next, page: "1" }));
  const { data, error, isPending } = usePurchases(slug, {
    q: q || undefined,
    status: status === "cancelled" ? "cancelled" : undefined,
    isOpen: status === "unpaid",
    isOverdue: status === "overdue",
    supplierId: supplierId || undefined,
    page,
  });
  const onNew = () => url.set({ new: "1", supplier: supplierId });
  return (
    <div>
      <Header supplierId={supplierId} supplierName={data?.data[0]?.supplierName} onNew={onNew} />
      <PurchaseEntrySheet
        slug={slug}
        isOpen={url.get("new") === "1"}
        initialSupplierId={url.get("supplier")}
        onClose={() => url.set({ new: "", supplier: "" })}
      />
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end gap-3">
          <SuggestSearch
            slug={slug}
            source={purchaseSource}
            className="min-w-56 flex-1"
            label="Search purchases"
            value={text}
            onChange={setText}
            placeholder="PUR number or supplier's invoice number"
          />
          <Segmented label="Status" options={[...STATUS]} value={status} onChange={(next) => url.set({ status: next, page: "1" })} />
        </div>
        {isPending ? <TableSkeleton caption="Purchases" columns={COLUMNS} /> : null}
        {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
        {data ? (
          <Results
            rows={data.data}
            q={q}
            onNew={onNew}
            footer={<Pagination label="Purchases" info={data.page} onPage={(p) => url.set({ page: String(p) })} />}
          />
        ) : null}
      </div>
    </div>
  );
}
