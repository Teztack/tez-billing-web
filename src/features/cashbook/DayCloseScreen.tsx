"use client";

import { useState } from "react";
import type { CashDay, DayClose } from "@/api/admin/cashbook.api";
import { AlertIcon, DayCloseIcon } from "@/assets/icons";
import { Card, EmptyState, ErrorState, PageHeader, SectionHeader, Spinner, Table, TableCell, TableRow, TextInput } from "@/components/ui";
import { useCashDay, useCloses } from "@/hooks/use-cashbook";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import { dateText, modeLabel, todayIso } from "./cashbook-labels";
import { CloseDayForm, differenceText } from "./CloseDayForm";

/*
  Day close: what the cash drawer should hold for a day — opening cash, cash in, cash out — the day's
  sales by payment mode, and either the form to close it or how it was closed. Recent closes below.
*/

const CLOSE_COLUMNS = [
  { label: "Day" },
  { label: "Expected", isNumeric: true },
  { label: "Counted", isNumeric: true },
  { label: "Difference" },
  { label: "Left in drawer", isNumeric: true },
];

function Row({ term, value, isTotal }: { term: string; value: string; isTotal?: boolean }) {
  return (
    <div className={isTotal ? "flex justify-between gap-4 border-t border-line pt-2 text-base font-semibold" : "flex justify-between gap-4"}>
      <dt className={isTotal ? undefined : "text-muted"}>{term}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function Drawer({ day }: { day: CashDay }) {
  const opening = day.close?.openingCashMinor ?? day.openingCashMinor;
  return (
    <Card as="section" title="Cash in the drawer">
      <dl className="flex flex-col gap-2 text-sm">
        <Row term="Opening cash" value={opening === null ? "Typed at the first close" : formatInr(opening)} />
        <Row term="+ Cash sales" value={formatInr(day.cashSalesMinor)} />
        <Row term="+ Credit collected in cash" value={formatInr(day.cashCollectedMinor)} />
        <Row term="− Cash refunds" value={formatInr(day.cashRefundsMinor)} />
        <Row term="− Cash expenses" value={formatInr(day.cashExpensesMinor)} />
        <Row term="− Cash paid to suppliers" value={formatInr(day.cashToSuppliersMinor)} />
        <Row term="Expected in the drawer" value={formatInr(day.close?.expectedCashMinor ?? day.expectedCashMinor)} isTotal />
      </dl>
    </Card>
  );
}

function SalesByMode({ day }: { day: CashDay }) {
  const total = day.salesByMode.reduce((a, m) => a + m.amountMinor, 0);
  return (
    <Card as="section" title="Sales by payment">
      {day.salesByMode.length === 0 ? (
        <p className="text-sm text-muted">No bills saved this day.</p>
      ) : (
        <dl className="flex flex-col gap-2 text-sm">
          {day.salesByMode.map((m) => (
            <Row key={m.mode} term={modeLabel(m.mode)} value={formatInr(m.amountMinor)} />
          ))}
          <Row term="Total sales" value={formatInr(total)} isTotal />
        </dl>
      )}
    </Card>
  );
}

function Closed({ close, late }: { close: DayClose; late: CashDay["lateBills"] }) {
  return (
    <Card as="section" title="Day closed" description={`Closed at ${new Date(close.createdAt).toLocaleTimeString("en-IN", { timeStyle: "short" })}.`}>
      <dl className="flex flex-col gap-2 text-sm">
        <Row term="Counted" value={formatInr(close.countedCashMinor)} />
        <Row term="Difference" value={differenceText(close.differenceMinor)} />
        <Row term="Taken to the bank" value={formatInr(close.depositedMinor)} />
        <Row term="Left in the drawer" value={formatInr(close.closingCashMinor)} isTotal />
      </dl>
      {close.note ? <p className="mt-3 text-sm text-muted">{close.note}</p> : null}
      {late && late.count > 0 ? (
        <p role="status" className="mt-4 flex items-start gap-2 rounded-control border border-line-strong bg-warning-soft p-3 text-sm text-fg">
          <AlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            {late.count} bill{late.count === 1 ? "" : "s"} ({formatInr(late.totalMinor)}, {formatInr(late.cashMinor)} in cash) reached the store after this day
            was closed — a phone billing offline synced later. The close stays as counted.
          </span>
        </p>
      ) : null}
    </Card>
  );
}

function RecentCloses({ slug }: { slug: string }) {
  const { data } = useCloses(slug);
  if (!data || data.data.length === 0) return null;
  return (
    <section aria-labelledby="closes-heading">
      <SectionHeader id="closes-heading" title="Recent closes" />
      <Table caption="Recent closes" columns={CLOSE_COLUMNS}>
        {data.data.map((c) => (
          <TableRow key={c.id}>
            <TableCell className="whitespace-nowrap font-medium">{dateText(c.date)}</TableCell>
            <TableCell isNumeric>{formatInr(c.expectedCashMinor)}</TableCell>
            <TableCell isNumeric>{formatInr(c.countedCashMinor)}</TableCell>
            <TableCell className={c.differenceMinor === 0 ? "text-muted" : "font-semibold"}>{differenceText(c.differenceMinor)}</TableCell>
            <TableCell isNumeric isMuted>
              {formatInr(c.closingCashMinor)}
            </TableCell>
          </TableRow>
        ))}
      </Table>
    </section>
  );
}

function DayBody({ slug, date }: { slug: string; date: string }) {
  const { data, error, isPending } = useCashDay(slug, date);
  if (isPending) return <Spinner label="Working out the day's cash" />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex flex-col gap-6">
        <Drawer day={data} />
        <SalesByMode day={data} />
      </div>
      {data.close ? <Closed close={data.close} late={data.lateBills} /> : <CloseDayForm key={data.date} slug={slug} day={data} />}
    </div>
  );
}

export function DayCloseScreen({ slug }: { slug: string }) {
  const [date, setDate] = useState(todayIso);
  return (
    <div>
      <PageHeader
        title="Day close"
        description="Count the cash drawer at the end of the day against what the books say."
        actions={<TextInput label="Day" type="date" value={date} onChange={(next) => next && setDate(next)} className="w-44" />}
      />
      <div className="flex flex-col gap-10">
        {date > todayIso() ? <EmptyState title="That day has not started yet" icon={DayCloseIcon} /> : <DayBody slug={slug} date={date} />}
        <RecentCloses slug={slug} />
      </div>
    </div>
  );
}
