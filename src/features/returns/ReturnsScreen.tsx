"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, EmptyState, Spinner } from "@/components/ui";
import { useCreditNotes } from "@/hooks/use-returns";
import { formatInr } from "@/lib/retail";
import { FindBill } from "./FindBill";
import { REFUND_LABEL } from "./return-labels";
import { ReturnForm } from "./ReturnForm";

/*
  Returns and exchanges: find the original bill, choose what comes back, and
  record it as a GST credit note. Recent credit notes on the right.
*/

function RecentNotes({ slug }: { slug: string }) {
  const { data, isPending } = useCreditNotes(slug);
  if (isPending) return <Spinner label="Loading credit notes" />;
  if (!data || data.length === 0) return <EmptyState title="No returns yet" />;
  return (
    <ul className="flex flex-col divide-y divide-line">
      {data.map((n) => (
        <li key={n.id} className="py-2 first:pt-0 last:pb-0">
          <Link href={`/returns/${n.id}`} className="flex justify-between gap-2 text-sm hover:underline">
            <span className="font-medium text-fg">{n.number}</span>
            <span className="text-muted">
              {REFUND_LABEL[n.refundMode]} · {formatInr(n.totalMinor)}
              {n.balanceMinor > 0 ? ` · ${formatInr(n.balanceMinor)} left` : ""}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ReturnsScreen({ slug }: { slug: string }) {
  const router = useRouter();
  const [billId, setBillId] = useState<string | null>(null);
  return (
    <div>
      <PageHeader
        title="Returns and exchanges"
        description="Find the bill, choose what comes back, refund it or give a credit note for an exchange."
        crumbs={[{ label: "Returns" }]}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <Card as="section" title="Return items" description="Scan or type the invoice number, or the customer's phone.">
          <div className="flex flex-col gap-4">
            <FindBill slug={slug} onPick={setBillId} />
            {billId ? <ReturnForm key={billId} slug={slug} billId={billId} onDone={(id) => router.push(`/returns/${id}`)} /> : null}
          </div>
        </Card>
        <Card as="section" title="Recent credit notes" description="Open one to print it or use it for an exchange.">
          <RecentNotes slug={slug} />
        </Card>
      </div>
    </div>
  );
}
