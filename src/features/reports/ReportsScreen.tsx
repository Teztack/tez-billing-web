"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorState } from "@/components/ui";
import { useTenant } from "@/context/tenant-context";
import { useSummary } from "@/hooks/use-reports";
import { ApiError } from "@/lib/api-client";
import { rangeFor, rangeLabel, todayIn, type Preset, type Range } from "@/lib/report-dates";
import { DiscountsCard, PaymentsCard, ReturnsCard, TopItemsCard } from "./BreakdownSection";
import { GstCard } from "./GstCard";
import { PeriodPicker } from "./PeriodPicker";
import { SalesTrend, SummaryTiles } from "./SummarySection";

/*
  The owner's dashboard: pick a period (in the store's timezone), then the
  headline numbers, the daily trend, and the breakdowns. Owners and managers only.
*/

const FORBIDDEN = 403;

export function ReportsScreen({ slug }: { slug: string }) {
  const site = useTenant();
  const [preset, setPreset] = useState<Preset | "custom">("thisMonth");
  const [range, setRange] = useState<Range>(() => rangeFor("thisMonth", todayIn(site.timezone)));
  const summary = useSummary(slug, range);

  const picker = (
    <PeriodPicker
      preset={preset}
      range={range}
      onPreset={(p) => {
        setPreset(p);
        setRange(rangeFor(p, todayIn(site.timezone)));
      }}
      onCustom={(r) => {
        setPreset("custom");
        setRange(r);
      }}
    />
  );

  if (summary.error instanceof ApiError && summary.error.status === FORBIDDEN) {
    return (
      <div>
        <PageHeader title="Reports" crumbs={[{ label: "Reports" }]} />
        <ErrorState message="Reports are for owners and managers." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Reports" description={`${rangeLabel(range)} · figures in the store's timezone`} crumbs={[{ label: "Reports" }]} />
      {picker}
      {summary.error ? (
        <ErrorState message={summary.error.message} requestId={summary.error instanceof ApiError ? summary.error.requestId : undefined} />
      ) : null}
      <SummaryTiles slug={slug} range={range} />
      <SalesTrend slug={slug} range={range} />
      <div className="grid gap-4 lg:grid-cols-2">
        <TopItemsCard slug={slug} range={range} />
        <PaymentsCard slug={slug} range={range} />
        <ReturnsCard slug={slug} range={range} />
        <DiscountsCard slug={slug} range={range} />
      </div>
      <GstCard slug={slug} range={range} />
    </div>
  );
}
