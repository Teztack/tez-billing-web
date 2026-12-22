"use client";

import type { BillSummary } from "@/api/retail.types";
import type { PageInfo } from "@/api/types";
import { BillingIcon, BillsIcon, PlusIcon } from "@/assets/icons";
import { Badge, Button, EmptyState, ErrorState, LinkButton, List, ListRow, PageHeader, Select, Spinner, StatusBadge } from "@/components/ui";
import { useBills } from "@/hooks/use-billing";
import { useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";

/*
  Every bill, newest first, filterable by status — or the bills that need an owner's look (a phone billing
  offline gave a discount or udhar past a limit). The filter and page live in the URL.
*/

const FILTERS = [
  { value: "final", label: "Saved" },
  { value: "held", label: "Held" },
  { value: "cancelled", label: "Cancelled" },
  { value: "all", label: "All" },
  { value: "review", label: "Needs review" },
];

const STATUS_LABEL: Record<string, string> = { final: "Saved", held: "Held", cancelled: "Cancelled" };
const STATUS_TONE: Record<string, string> = { final: "active", held: "waiting", cancelled: "closed" };
const DEFAULTS = { status: "final", page: "1" };

const whenText = (b: BillSummary) => new Date(b.finalizedAt ?? b.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function BillRows({ bills }: { bills: BillSummary[] }) {
  return (
    <List label="Bills">
      {bills.map((b) => (
        <ListRow
          key={b.id}
          href={`/bills/${b.id}`}
          icon={BillingIcon}
          title={b.invoiceNumber ?? "Held bill"}
          meta={`${whenText(b)} · ${b.counter}${b.deviceId ? " · billed offline" : ""}`}
          trailing={
            <span className="flex items-center gap-3">
              <span className="text-sm font-medium text-fg tabular-nums">{formatInr(b.totalMinor)}</span>
              {b.isReviewNeeded ? <Badge tone="warning">Needs review</Badge> : null}
              {b.isImported ? <Badge>Imported</Badge> : null}
              <span className="hidden sm:inline">
                <StatusBadge status={STATUS_TONE[b.status] ?? b.status} label={STATUS_LABEL[b.status] ?? b.status} />
              </span>
            </span>
          }
        />
      ))}
    </List>
  );
}

function Pager({ page, info, onPage }: { page: number; info: PageInfo; onPage: (page: number) => void }) {
  if (info.totalPages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4">
      <p className="text-sm text-subtle tabular-nums">
        Page {page} of {info.totalPages}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" isDisabled={page <= 1} onPress={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button variant="secondary" size="sm" isDisabled={page >= info.totalPages} onPress={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  );
}

function Results({ bills, status }: { bills: BillSummary[]; status: string }) {
  if (bills.length > 0) return <BillRows bills={bills} />;
  const label = FILTERS.find((f) => f.value === status)?.label.toLowerCase() ?? "";
  if (status === "review") {
    return (
      <EmptyState title="Nothing to review" icon={BillsIcon}>
        Bills from phones billing offline with a discount or udhar past a limit appear here.
      </EmptyState>
    );
  }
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

export function BillList({ slug }: { slug: string }) {
  const url = useUrlState(DEFAULTS);
  const status = url.get("status");
  const page = Math.max(1, Number(url.get("page")) || 1);
  const isReview = status === "review";
  const { data, error, isPending } = useBills(slug, { status: status === "all" || isReview ? undefined : status, isReviewNeeded: isReview, page });
  return (
    <div>
      <PageHeader
        title="Bills"
        description="Every invoice, newest first. Open one to reprint or cancel it."
        actions={
          <Select label="Show" value={status} onChange={(next) => url.set({ status: next, page: "1" })} className="w-40">
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </Select>
        }
      />
      <div className="flex flex-col gap-4">
        {isPending ? <Spinner label="Loading bills" /> : null}
        {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
        {data ? <Results bills={data.data} status={status} /> : null}
        {data ? <Pager page={page} info={data.page} onPage={(p) => url.set({ page: String(p) })} /> : null}
      </div>
    </div>
  );
}
