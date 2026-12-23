"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AlertIcon, BillingIcon, ExpensesIcon, PlusIcon, PurchasesIcon, ReturnsIcon, StockIcon, Users, WalletIcon, type Icon } from "@/assets/icons";
import { Badge, Card, EmptyState, StatTile, StatusBadge, Skeleton } from "@/components/ui";
import { useTenant } from "@/context/tenant-context";
import { useBills, useMe } from "@/hooks/use-billing";
import { useDuesSummary } from "@/hooks/use-dues";
import { useSummary } from "@/hooks/use-reports";
import { useStock, useStockSummary } from "@/hooks/use-stock";
import { todayIn } from "@/lib/report-dates";
import { axesText, canManage, formatInr } from "@/lib/retail";

/*
  Home: the day at a glance and the next thing to do in one click. Quick actions first (new bill, return, customer,
  purchase, expense), then today's sales, what customers owe and what is running low (owners and managers), the
  latest bills and the items to reorder. Cashiers see the actions and the latest bills.
*/

interface Action {
  href: string;
  label: string;
  hint: string;
  icon: Icon;
  isManagerOnly?: boolean;
}

const ACTIONS: Action[] = [
  { href: "/pos", label: "New bill", hint: "Scan, pay, print", icon: BillingIcon },
  { href: "/returns?new=1", label: "Return or exchange", hint: "From the bill number", icon: ReturnsIcon },
  { href: "/customers?new=1", label: "Add customer", hint: "Udhar, B2B buyers", icon: Users, isManagerOnly: true },
  { href: "/purchases?new=1", label: "Enter a purchase", hint: "Stock in from a supplier", icon: PurchasesIcon, isManagerOnly: true },
  { href: "/catalog?new=1", label: "Add an item", hint: "With sizes and colours", icon: PlusIcon, isManagerOnly: true },
  { href: "/expenses?new=1", label: "Record expense", hint: "Tea, rent, transport", icon: ExpensesIcon },
];

const NOON = 12;
const EVENING = 17;
const greeting = (hour: number) => (hour < NOON ? "Good morning" : hour < EVENING ? "Good afternoon" : "Good evening");

function QuickActions({ isManager }: { isManager: boolean }) {
  return (
    <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {ACTIONS.filter((a) => isManager || !a.isManagerOnly).map(({ href, label, hint, icon: IconComponent }, i) => (
        <Link
          key={href}
          href={href}
          className={
            i === 0
              ? "flex flex-col gap-2 rounded-card bg-primary p-4 text-primary-fg shadow-card transition-colors duration-150 hover:bg-primary-hover"
              : "flex flex-col gap-2 rounded-card border border-line bg-surface-raised p-4 text-fg shadow-card transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-pop"
          }
        >
          <IconComponent aria-hidden className="size-5" />
          <span className="text-sm font-semibold">{label}</span>
          <span className={i === 0 ? "text-xs opacity-80" : "text-xs text-muted"}>{hint}</span>
        </Link>
      ))}
    </section>
  );
}

const LOADING = <Skeleton className="h-24 rounded-card" />;

function SalesTiles({ slug }: { slug: string }) {
  const site = useTenant();
  const today = todayIn(site.timezone);
  const { data, isPending } = useSummary(slug, { from: today, to: today });
  if (isPending) {
    return (
      <>
        {LOADING}
        {LOADING}
      </>
    );
  }
  const s = data ?? { netSalesMinor: 0, bills: 0, averageBillMinor: 0, piecesSold: 0 };
  return (
    <>
      <StatTile icon={WalletIcon} isHero label="Sales today" value={formatInr(s.netSalesMinor)} detail={`${s.bills} bills`} />
      <StatTile icon={BillingIcon} label="Average bill" value={formatInr(s.averageBillMinor)} detail={`${s.piecesSold} pieces sold`} />
    </>
  );
}

function DuesTile({ slug }: { slug: string }) {
  const { data, isPending } = useDuesSummary(slug);
  if (isPending) return LOADING;
  const owed = data?.receivable ?? { totalMinor: 0, customers: 0 };
  return <StatTile icon={Users} label="Customers owe you" value={formatInr(owed.totalMinor)} detail={`${owed.customers} customers`} />;
}

function StockTile({ slug }: { slug: string }) {
  const { data, isPending } = useStockSummary(slug);
  if (isPending) return LOADING;
  return <StatTile icon={AlertIcon} label="Running low" value={String(data?.lowCount ?? 0)} detail={`${data?.outCount ?? 0} out of stock`} />;
}

function Tiles({ slug }: { slug: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <SalesTiles slug={slug} />
      <DuesTile slug={slug} />
      <StockTile slug={slug} />
    </div>
  );
}

function Panel({ title, href, linkLabel, children }: { title: string; href: string; linkLabel: string; children: ReactNode }) {
  return (
    <Card
      as="section"
      title={title}
      padding="sm"
      actions={
        <Link href={href} className="text-sm font-medium text-fg underline underline-offset-4 hover:no-underline">
          {linkLabel}
        </Link>
      }
    >
      {children}
    </Card>
  );
}

const STATUS_TONE: Record<string, string> = { final: "active", held: "waiting", cancelled: "closed" };
const STATUS_LABEL: Record<string, string> = { final: "Saved", held: "Held", cancelled: "Cancelled" };
const timeText = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeStyle: "short" });
const RECENT = 6;

function RecentBills({ slug }: { slug: string }) {
  const { data, isPending } = useBills(slug, { page: 1 });
  const bills = (data?.data ?? []).slice(0, RECENT);
  return (
    <Panel title="Latest bills" href="/bills?status=all" linkLabel="All bills">
      {isPending ? <Skeleton className="h-40" /> : null}
      {!isPending && bills.length === 0 ? <EmptyState title="No bills yet" icon={BillingIcon} /> : null}
      <ul className="flex flex-col divide-y divide-line">
        {bills.map((b) => (
          <li key={b.id}>
            <Link href={`/bills/${b.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-surface-sunken/60">
              <span className="min-w-0">
                <span className="block truncate font-medium text-fg">{b.invoiceNumber ?? "Held bill"}</span>
                <span className="text-xs text-muted">{timeText(b.finalizedAt ?? b.createdAt)}</span>
              </span>
              <span className="flex items-center gap-2">
                <StatusBadge status={STATUS_TONE[b.status] ?? b.status} label={STATUS_LABEL[b.status] ?? b.status} />
                <span className="font-medium tabular-nums">{formatInr(b.totalMinor)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function LowStock({ slug }: { slug: string }) {
  const { data, isPending } = useStock(slug, { show: "low", page: 1 });
  const rows = (data?.data ?? []).slice(0, RECENT);
  return (
    <Panel title="Running low" href="/stock?show=low" linkLabel="All low stock">
      {isPending ? <Skeleton className="h-40" /> : null}
      {!isPending && rows.length === 0 ? <EmptyState title="Nothing is running low" icon={StockIcon} /> : null}
      <ul className="flex flex-col divide-y divide-line">
        {rows.map((r) => (
          <li key={r.variantId}>
            <Link href={`/stock/${r.variantId}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-surface-sunken/60">
              <span className="min-w-0 truncate">
                <span className="font-medium text-fg">{r.styleName}</span> <span className="text-muted">{axesText(r.axes)}</span>
              </span>
              <Badge>{r.onHand} left</Badge>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function HomeScreen({ slug }: { slug: string }) {
  const me = useMe(slug);
  const isManager = canManage(me.data?.role);
  const first = (me.data?.name ?? "").split(/\s+/)[0];
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-fg sm:text-3xl">
          {greeting(new Date().getHours() || NOON)}
          {first ? `, ${first}` : ""}
        </h1>
        <p className="text-sm text-muted">Start a bill, or pick up where you left off.</p>
      </header>
      <QuickActions isManager={isManager} />
      {isManager ? <Tiles slug={slug} /> : null}
      <div className="grid gap-6 lg:grid-cols-2">
        <RecentBills slug={slug} />
        {isManager ? <LowStock slug={slug} /> : null}
      </div>
    </div>
  );
}
