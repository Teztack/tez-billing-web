"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Customer } from "@/api/retail.types";
import { PlusIcon, SearchIcon, Users } from "@/assets/icons";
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
import { useMe } from "@/hooks/use-billing";
import { useCustomers } from "@/hooks/use-customers";
import { useUrlDialog, useUrlState } from "@/hooks/use-url-state";
import { customerSource } from "@/features/shared/search-sources";
import { SuggestSearch } from "@/features/shared/SuggestSearch";
import { CustomerFormDialog } from "./CustomerForm";
import { ApiError } from "@/lib/api-client";
import { canManage, formatInr } from "@/lib/retail";

/*
  Customers: everyone who gave a phone number at the counter, searchable by name or phone, and the
  ones who owe money (udhar) first when that filter is on. A paged table; search, filter and page live in the
  URL, and "Add customer" opens a dialog (?new=1).
*/

const DEFAULTS = { q: "", show: "all", page: "1" };
const COLUMNS: TableColumn[] = [{ label: "Customer" }, { label: "GSTIN", isWide: true }, { label: "Balance", isNumeric: true }];
const SEARCH_DELAY_MS = 300;
const SHOW = [
  { value: "all", label: "All" },
  { value: "due", label: "Owe money" },
  { value: "archived", label: "Archived" },
] as const;

type Show = (typeof SHOW)[number]["value"];

const EMPTY_TITLE: Record<Show, string> = { all: "No customers yet", due: "Nobody owes you money", archived: "No archived customers" };
const EMPTY_TEXT: Record<Show, string> = {
  all: "Customers appear here when a bill is saved with their phone number, or when a manager adds one.",
  due: "Credit (udhar) taken on bills appears here until it is paid.",
  archived: "Customers you archive are kept here and can be restored.",
};

function Balance({ c }: { c: Customer }) {
  if (c.isArchived) return <Badge>Archived</Badge>;
  if (c.creditDueMinor < 0) return <span className="text-muted">Advance {formatInr(-c.creditDueMinor)}</span>;
  if (c.creditDueMinor > 0) {
    return (
      <span>
        <span className="mr-2 hidden text-xs text-subtle sm:inline">Owes</span>
        <span className="font-semibold">{formatInr(c.creditDueMinor)}</span>
      </span>
    );
  }
  return <Badge>Settled</Badge>;
}

function CustomerRows({ rows, footer }: { rows: Customer[]; footer: ReactNode }) {
  return (
    <Table caption="Customers" columns={COLUMNS} footer={footer}>
      {rows.map((c) => (
        <TableRow key={c.id}>
          <TableCell>
            <TableLink href={`/customers/${c.id}`}>{c.name || c.phone}</TableLink>
            <span className="block text-xs text-subtle tabular-nums">{c.name ? c.phone : "No name yet"}</span>
          </TableCell>
          <TableCell isMuted isWide className="font-mono text-xs">
            {c.gstin ?? "—"}
          </TableCell>
          <TableCell isNumeric>
            <Balance c={c} />
          </TableCell>
        </TableRow>
      ))}
    </Table>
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

function Results({ rows, q, show, footer }: { rows: Customer[]; q: string; show: Show; footer: ReactNode }) {
  if (rows.length > 0) return <CustomerRows rows={rows} footer={footer} />;
  if (q) {
    return (
      <EmptyState title={`No customer matches “${q}”`} icon={SearchIcon}>
        Check the spelling, or search by the last digits of their phone number.
      </EmptyState>
    );
  }
  return (
    <EmptyState title={EMPTY_TITLE[show]} icon={Users}>
      {EMPTY_TEXT[show]}
    </EmptyState>
  );
}

/** "Add customer" for owners and managers. */
function Header({ slug }: { slug: string }) {
  const me = useMe(slug);
  const dialog = useUrlDialog("new");
  const isManager = canManage(me.data?.role);
  const action = isManager ? (
    <Button icon={PlusIcon} onPress={dialog.open}>
      Add customer
    </Button>
  ) : undefined;
  return (
    <>
      <PageHeader title="Customers" description="Find a customer, see what they owe, and record money they pay back." actions={action} />
      {isManager ? <CustomerFormDialog slug={slug} isOpen={dialog.isOpen} onClose={dialog.close} /> : null}
    </>
  );
}

function useShow() {
  const url = useUrlState(DEFAULTS);
  const show: Show = SHOW.find((s) => s.value === url.get("show"))?.value ?? "all";
  return { url, q: url.get("q"), show };
}

/** The archived view lists only archived customers (the API returns them alongside the live ones). */
const visibleRows = (rows: Customer[] | undefined, show: Show) => (show === "archived" ? (rows ?? []).filter((c) => c.isArchived) : (rows ?? []));

export function CustomerList({ slug }: { slug: string }) {
  const { url, q, show } = useShow();
  const [text, setText] = useSearch(q, (next) => url.set({ q: next, page: "1" }));
  const page = Math.max(1, Number(url.get("page")) || 1);
  const { data, error, isPending } = useCustomers(slug, { q: q || undefined, hasDue: show === "due", includeArchived: show === "archived", page });
  const rows = visibleRows(data?.data, show);
  return (
    <div>
      <Header slug={slug} />
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end gap-3">
          <SuggestSearch
            slug={slug}
            source={customerSource}
            className="min-w-56 flex-1"
            label="Search customers"
            value={text}
            onChange={setText}
            placeholder="Name or phone number"
          />
          <Segmented label="Show" options={[...SHOW]} value={show} onChange={(next) => url.set({ show: next, page: "1" })} />
        </div>
        {isPending ? <TableSkeleton caption="Customers" columns={COLUMNS} /> : null}
        {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
        {data ? (
          <Results rows={rows} q={q} show={show} footer={<Pagination label="Customers" info={data.page} onPage={(p) => url.set({ page: String(p) })} />} />
        ) : null}
      </div>
    </div>
  );
}
