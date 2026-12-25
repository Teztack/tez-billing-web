"use client";

import { ReportsIcon } from "@/assets/icons";
import { Checkbox, EmptyState, ErrorState, PageHeader, Tabs } from "@/components/ui";
import { useTenant } from "@/context/tenant-context";
import { useSummary } from "@/hooks/use-reports";
import { useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api-client";
import { PRESETS, rangeFor, rangeLabel, todayIn, type Preset, type Range } from "@/lib/report-dates";
import { DiscountsCard, PaymentsCard, ReturnsCard, TopItemsCard } from "./BreakdownSection";
import { FilingSection } from "./FilingSection";
import { GstCard } from "./GstCard";
import { PeriodPicker } from "./PeriodPicker";
import { SalesTrend, SummaryTiles } from "./SummarySection";

/*
  The owner's dashboard: pick a period (in the store's timezone; kept in the URL so a view can be shared), then
  three tabs: Sales (headline numbers, daily trend, breakdowns), GST (by HSN and rate) and Filing (GSTR-1,
  GSTR-3B, purchase register, profit). Owners and managers only.
*/

const FORBIDDEN = 403;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULTS = { period: "thisMonth", from: "", to: "", imported: "", tab: "sales" };
const TABS = [
  { key: "sales", label: "Sales" },
  { key: "gst", label: "GST" },
  { key: "filing", label: "Filing" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const isPreset = (value: string): value is Preset => PRESETS.some((p) => p.value === value);

function usePeriod(timezone: string) {
  const url = useUrlState(DEFAULTS);
  const period = url.get("period");
  const from = url.get("from");
  const to = url.get("to");
  const isCustom = period === "custom" && DATE.test(from) && DATE.test(to);
  const preset: Preset | "custom" = isCustom ? "custom" : isPreset(period) ? period : "thisMonth";
  const dates: Range = isCustom ? { from, to } : rangeFor(preset as Preset, todayIn(timezone));
  const isIncludingImported = url.get("imported") === "1";
  const range: Range = isIncludingImported ? { ...dates, includeImported: true } : dates;
  const tab: Tab = TABS.find((t) => t.key === url.get("tab"))?.key ?? "sales";
  const query = (key: Tab) => {
    const next = new URLSearchParams();
    for (const k of ["period", "from", "to", "imported"] as const) if (url.get(k) && url.get(k) !== DEFAULTS[k]) next.set(k, url.get(k));
    if (key !== "sales") next.set("tab", key);
    const text = next.toString();
    return text ? `?${text}` : "?";
  };
  return {
    tab,
    tabs: TABS.map((t) => ({ key: t.key, label: t.label, href: query(t.key) })),
    preset,
    range,
    isIncludingImported,
    onImported: (isOn: boolean) => url.set({ imported: isOn ? "1" : "" }),
    onPreset: (p: Preset) => url.set({ period: p, from: "", to: "" }),
    onCustom: (r: Range) => url.set({ period: "custom", from: r.from, to: r.to }),
  };
}

export function ReportsScreen({ slug }: { slug: string }) {
  const site = useTenant();
  const period = usePeriod(site.timezone);
  const { range } = period;
  const summary = useSummary(slug, range);

  if (summary.error instanceof ApiError && summary.error.status === FORBIDDEN) {
    return (
      <div>
        <PageHeader title="Reports" />
        <EmptyState title="Reports are for owners and managers" icon={ReportsIcon}>
          Ask the store owner if you need sales figures.
        </EmptyState>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Reports" description={`${rangeLabel(range)} · figures in the store’s timezone`} />
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 rounded-card border border-line bg-surface-raised p-4 shadow-card">
          <PeriodPicker preset={period.preset} range={range} onPreset={period.onPreset} onCustom={period.onCustom} />
          <Checkbox
            label="Include bills from before Tezretail"
            hint="Left out by default: their GST was filed with your old system."
            isChecked={period.isIncludingImported}
            onChange={period.onImported}
          />
        </div>
        <Tabs label="Reports" current={period.tab} tabs={period.tabs} />
        {summary.error ? (
          <ErrorState message={summary.error.message} requestId={summary.error instanceof ApiError ? summary.error.requestId : undefined} />
        ) : null}
        {period.tab === "sales" ? (
          <>
            <SummaryTiles slug={slug} range={range} />
            <SalesTrend slug={slug} range={range} />
            <div className="grid gap-6 lg:grid-cols-2">
              <TopItemsCard slug={slug} range={range} />
              <PaymentsCard slug={slug} range={range} />
              <ReturnsCard slug={slug} range={range} />
              <DiscountsCard slug={slug} range={range} />
            </div>
          </>
        ) : null}
        {period.tab === "gst" ? <GstCard slug={slug} range={range} /> : null}
        {period.tab === "filing" ? <FilingSection slug={slug} range={range} /> : null}
      </div>
    </div>
  );
}
