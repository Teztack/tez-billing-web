"use client";

import { useState } from "react";
import type { Range } from "@/api/admin/reports.api";
import { Segmented, SectionHeader } from "@/components/ui";
import { Gstr1Card } from "./Gstr1Card";
import { Gstr3bCard } from "./Gstr3bCard";
import { ProfitCard } from "./ProfitCard";
import { PurchaseRegisterCard } from "./PurchaseRegisterCard";

/* For the accountant: profit and loss, the GST returns' figures and the purchase register, each as CSV. */

type Report = "profit" | "gstr3b" | "gstr1" | "purchases";

const REPORTS: Array<{ value: Report; label: string }> = [
  { value: "profit", label: "Profit and loss" },
  { value: "gstr3b", label: "GSTR-3B" },
  { value: "gstr1", label: "GSTR-1" },
  { value: "purchases", label: "Purchase register" },
];

function Chosen({ slug, range, report }: { slug: string; range: Range; report: Report }) {
  if (report === "profit") return <ProfitCard slug={slug} range={range} />;
  if (report === "gstr3b") return <Gstr3bCard slug={slug} range={range} />;
  if (report === "gstr1") return <Gstr1Card slug={slug} range={range} />;
  return <PurchaseRegisterCard slug={slug} range={range} />;
}

export function FilingSection({ slug, range }: { slug: string; range: Range }) {
  const [report, setReport] = useState<Report>("profit");
  return (
    <section aria-labelledby="filing-heading" className="flex flex-col gap-4">
      <SectionHeader id="filing-heading" title="For your accountant" description="Same period as above. Every table downloads as CSV for Excel." />
      <Segmented label="Report" options={REPORTS} value={report} onChange={setReport} />
      <Chosen slug={slug} range={range} report={report} />
    </section>
  );
}
