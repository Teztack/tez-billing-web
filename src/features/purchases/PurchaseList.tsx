"use client";

import { useEffect, useState } from "react";
import type { PurchaseSummary } from "@/api/admin/purchases.api";
import { PlusIcon, SearchIcon, PurchasesIcon } from "@/assets/icons";
import { Badge, EmptyState, ErrorState, LinkButton, List, ListRow, PageHeader, Segmented, Spinner, TextInput } from "@/components/ui";
import { usePurchases } from "@/hooks/use-purchases";
import { useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import { dateText } from "./purchase-labels";

/*
  Purchases: supplier bills entered, newest bill first. Search by our entry number or the supplier's
  invoice number; filter by status, or by one supplier (from the supplier's page).
*/

const DEFAULTS = { q: "", status: "all", supplierId: "" };
const SEARCH_DELAY_MS = 300;
const STATUS = [
  { value: "all", label: "All" },
  { value: "unpaid", label: "Unpaid" },
  { value: "overdue", label: "Overdue" },
  { value: "cancelled", label: "Cancelled" },
] as const;

type Status = (typeof STATUS)[number]["value"];

function PurchaseRows({ rows }: { rows: PurchaseSummary[] }) {
  return (
    <List label="Purchases">
      {rows.map((p) => (
        <ListRow
          key={p.id}
          href={`/purchases/${p.id}`}
          icon={PurchasesIcon}
          title={`${p.supplierName} · ${p.supplierInvoiceNumber}`}
          meta={`${p.number} · billed ${dateText(p.supplierInvoiceDate)}${p.outstandingMinor > 0 ? ` · ${formatInr(p.outstandingMinor)} left, due ${dateText(p.dueDate)}` : ""}`}
          trailing={
            <span className="flex items-center gap-2">
              {p.status === "cancelled" ? <Badge>Cancelled</Badge> : null}
              <span className={p.status === "cancelled" ? "text-sm text-subtle line-through tabular-nums" : "text-sm font-semibold text-fg tabular-nums"}>
                {formatInr(p.totalMinor)}
              </span>
            </span>
          }
        />
      ))}
    </List>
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

function Results({ rows, q }: { rows: PurchaseSummary[]; q: string }) {
  if (rows.length > 0) return <PurchaseRows rows={rows} />;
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
        <LinkButton href="/purchases/new" icon={PlusIcon}>
          Enter a purchase
        </LinkButton>
      }
    >
      Enter each supplier bill here: stock goes up, costs update and the supplier&apos;s balance grows.
    </EmptyState>
  );
}

/** The header changes when the list is one supplier's purchases (opened from their page). */
function Header({ supplierId, supplierName }: { supplierId: string; supplierName?: string }) {
  if (!supplierId) {
    const action = (
      <LinkButton href="/purchases/new" icon={PlusIcon}>
        New purchase
      </LinkButton>
    );
    return <PageHeader title="Purchases" description="Supplier bills you entered: stock in, costs and what you owe." actions={action} />;
  }
  const name = supplierName ?? "Supplier";
  return (
    <PageHeader
      title="Purchases"
      description={`Bills from ${name}.`}
      back={{ href: `/suppliers/${supplierId}`, label: name }}
      actions={
        <LinkButton href={`/purchases/new?supplier=${supplierId}`} icon={PlusIcon}>
          New purchase
        </LinkButton>
      }
    />
  );
}

function useFilters() {
  const url = useUrlState(DEFAULTS);
  const status: Status = STATUS.find((s) => s.value === url.get("status"))?.value ?? "all";
  return { url, q: url.get("q"), supplierId: url.get("supplierId"), status };
}

export function PurchaseList({ slug }: { slug: string }) {
  const { url, q, supplierId, status } = useFilters();
  const [text, setText] = useSearch(q, (next) => url.set({ q: next }));
  const { data, error, isPending } = usePurchases(slug, {
    q: q || undefined,
    status: status === "cancelled" ? "cancelled" : undefined,
    isOpen: status === "unpaid",
    isOverdue: status === "overdue",
    supplierId: supplierId || undefined,
  });
  return (
    <div>
      <Header supplierId={supplierId} supplierName={data?.data[0]?.supplierName} />
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end gap-3">
          <TextInput
            className="min-w-56 flex-1"
            label="Search purchases"
            isLabelHidden
            type="search"
            icon={SearchIcon}
            value={text}
            onChange={setText}
            placeholder="PUR number or supplier's invoice number"
          />
          <Segmented label="Status" options={[...STATUS]} value={status} onChange={(next) => url.set({ status: next })} />
        </div>
        {isPending ? <Spinner label="Loading purchases" /> : null}
        {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
        {data ? <Results rows={data.data} q={q} /> : null}
      </div>
    </div>
  );
}
