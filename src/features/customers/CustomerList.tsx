"use client";

import { useEffect, useState } from "react";
import type { Customer } from "@/api/retail.types";
import { SearchIcon, UserIcon, Users } from "@/assets/icons";
import { Badge, EmptyState, ErrorState, List, ListRow, PageHeader, Segmented, Spinner, TextInput } from "@/components/ui";
import { useCustomers } from "@/hooks/use-customers";
import { useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";

/*
  Customers: everyone who gave a phone number at the counter, searchable by name or phone, and the
  ones who owe money (udhar) first when that filter is on. Search and filter live in the URL.
*/

const DEFAULTS = { q: "", show: "all" };
const SEARCH_DELAY_MS = 300;
const SHOW = [
  { value: "all", label: "All" },
  { value: "due", label: "Owe money" },
] as const;

type Show = (typeof SHOW)[number]["value"];

function CustomerRows({ rows }: { rows: Customer[] }) {
  return (
    <List label="Customers">
      {rows.map((c) => (
        <ListRow
          key={c.id}
          href={`/customers/${c.id}`}
          icon={UserIcon}
          title={c.name || c.phone}
          meta={[c.name ? c.phone : null, c.gstin ? `GSTIN ${c.gstin}` : null].filter(Boolean).join(" · ") || "No name yet"}
          trailing={
            c.creditDueMinor > 0 ? (
              <span className="flex items-center gap-2">
                <span className="hidden text-xs text-subtle sm:inline">Owes</span>
                <span className="text-sm font-semibold text-fg tabular-nums">{formatInr(c.creditDueMinor)}</span>
              </span>
            ) : (
              <Badge>Settled</Badge>
            )
          }
        />
      ))}
    </List>
  );
}

/** The search box: typed text goes to the URL after a short pause, so every key press is not a request. */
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

function Results({ rows, q, show }: { rows: Customer[]; q: string; show: Show }) {
  if (rows.length > 0) return <CustomerRows rows={rows} />;
  if (q) {
    return (
      <EmptyState title={`No customer matches “${q}”`} icon={SearchIcon}>
        Check the spelling, or search by the last digits of their phone number.
      </EmptyState>
    );
  }
  return (
    <EmptyState title={show === "due" ? "Nobody owes you money" : "No customers yet"} icon={Users}>
      {show === "due" ? "Credit (udhar) taken on bills appears here until it is paid." : "Customers appear here when a bill is saved with their phone number."}
    </EmptyState>
  );
}

export function CustomerList({ slug }: { slug: string }) {
  const url = useUrlState(DEFAULTS);
  const q = url.get("q");
  const show: Show = url.get("show") === "due" ? "due" : "all";
  const [text, setText] = useSearch(q, (next) => url.set({ q: next }));
  const { data, error, isPending } = useCustomers(slug, { q: q || undefined, hasDue: show === "due" });
  return (
    <div>
      <PageHeader title="Customers" description="Find a customer, see what they owe, and record money they pay back." />
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end gap-3">
          <TextInput
            className="min-w-56 flex-1"
            label="Search customers"
            isLabelHidden
            type="search"
            icon={SearchIcon}
            value={text}
            onChange={setText}
            placeholder="Name or phone number"
          />
          <Segmented label="Show" options={[...SHOW]} value={show} onChange={(next) => url.set({ show: next })} />
        </div>
        {isPending ? <Spinner label="Loading customers" /> : null}
        {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
        {data ? <Results rows={data.data} q={q} show={show} /> : null}
      </div>
    </div>
  );
}
