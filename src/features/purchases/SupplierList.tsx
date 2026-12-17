"use client";

import { useEffect, useState } from "react";
import type { Supplier } from "@/api/admin/purchases.api";
import { SuppliersIcon, PlusIcon, SearchIcon } from "@/assets/icons";
import { Badge, EmptyState, ErrorState, LinkButton, List, ListRow, PageHeader, Segmented, Spinner, TextInput } from "@/components/ui";
import { useSuppliers } from "@/hooks/use-purchases";
import { useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api-client";
import { balanceText } from "./purchase-labels";

/*
  Suppliers: search by name, phone or GSTIN; "We owe" puts the largest balances first. Search and
  filter live in the URL. Owners and managers only.
*/

const DEFAULTS = { q: "", show: "all" };
const SEARCH_DELAY_MS = 300;
const SHOW = [
  { value: "all", label: "All" },
  { value: "due", label: "We owe" },
] as const;

type Show = (typeof SHOW)[number]["value"];

function SupplierRows({ rows }: { rows: Supplier[] }) {
  return (
    <List label="Suppliers">
      {rows.map((s) => (
        <ListRow
          key={s.id}
          href={`/suppliers/${s.id}`}
          icon={SuppliersIcon}
          title={s.name}
          meta={[s.phone || null, s.gstin ? `GSTIN ${s.gstin}` : null].filter(Boolean).join(" · ") || "No contact details"}
          trailing={
            s.balanceDueMinor === 0 ? (
              <Badge>Settled</Badge>
            ) : (
              <span className="text-sm font-semibold text-fg tabular-nums">{balanceText(s.balanceDueMinor)}</span>
            )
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

function Results({ rows, q, show }: { rows: Supplier[]; q: string; show: Show }) {
  if (rows.length > 0) return <SupplierRows rows={rows} />;
  if (q) {
    return (
      <EmptyState title={`No supplier matches “${q}”`} icon={SearchIcon}>
        Check the spelling, or search by phone number or GSTIN.
      </EmptyState>
    );
  }
  return (
    <EmptyState
      title={show === "due" ? "You owe no supplier anything" : "No suppliers yet"}
      icon={SuppliersIcon}
      action={
        show === "due" ? undefined : (
          <LinkButton href="/suppliers/new" icon={PlusIcon}>
            Add a supplier
          </LinkButton>
        )
      }
    >
      {show === "due"
        ? "Unpaid purchase bills appear here until you pay them."
        : "Add the mills and wholesalers you buy from, then enter their bills under Purchases."}
    </EmptyState>
  );
}

function errorOf(error: Error | null) {
  return error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null;
}

export function SupplierList({ slug }: { slug: string }) {
  const url = useUrlState(DEFAULTS);
  const q = url.get("q");
  const show: Show = url.get("show") === "due" ? "due" : "all";
  const [text, setText] = useSearch(q, (next) => url.set({ q: next }));
  const { data, error, isPending } = useSuppliers(slug, { q: q || undefined, hasDue: show === "due" });
  return (
    <div>
      <PageHeader
        title="Suppliers"
        description="Who you buy from, and what you owe each of them."
        actions={
          <LinkButton href="/suppliers/new" icon={PlusIcon}>
            Add supplier
          </LinkButton>
        }
      />
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end gap-3">
          <TextInput
            className="min-w-56 flex-1"
            label="Search suppliers"
            isLabelHidden
            type="search"
            icon={SearchIcon}
            value={text}
            onChange={setText}
            placeholder="Name, phone or GSTIN"
          />
          <Segmented label="Show" options={[...SHOW]} value={show} onChange={(next) => url.set({ show: next })} />
        </div>
        {isPending ? <Spinner label="Loading suppliers" /> : null}
        {errorOf(error)}
        {data ? <Results rows={data.data} q={q} show={show} /> : null}
      </div>
    </div>
  );
}
