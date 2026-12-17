"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ReturnsIcon } from "@/assets/icons";
import { Card, EmptyState, List, ListRow, PageHeader, SectionHeader, Spinner } from "@/components/ui";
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
  if (!data || data.length === 0) {
    return (
      <EmptyState title="No returns yet" icon={ReturnsIcon}>
        Credit notes you issue appear here, ready to print or use for an exchange.
      </EmptyState>
    );
  }
  return (
    <List label="Recent credit notes">
      {data.map((n) => (
        <ListRow
          key={n.id}
          href={`/returns/${n.id}`}
          title={n.number}
          meta={`${REFUND_LABEL[n.refundMode]}${n.balanceMinor > 0 ? ` · ${formatInr(n.balanceMinor)} left` : ""}`}
          trailing={<span className="text-sm font-medium text-fg tabular-nums">{formatInr(n.totalMinor)}</span>}
        />
      ))}
    </List>
  );
}

export function ReturnsScreen({ slug }: { slug: string }) {
  const router = useRouter();
  const [billId, setBillId] = useState<string | null>(null);
  return (
    <div>
      <PageHeader title="Returns and exchanges" description="Find the bill, choose what comes back, refund it or give a credit note for an exchange." />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-8">
        <Card as="section" title="Return items" description="Scan or type the invoice number, or the customer's phone.">
          <div className="flex flex-col gap-4">
            <FindBill slug={slug} onPick={setBillId} />
            {billId ? <ReturnForm key={billId} slug={slug} billId={billId} onDone={(id) => router.push(`/returns/${id}`)} /> : null}
          </div>
        </Card>
        <section aria-labelledby="recent-notes-heading">
          <SectionHeader id="recent-notes-heading" title="Recent credit notes" description="Open one to print it or use it for an exchange." />
          <RecentNotes slug={slug} />
        </section>
      </div>
    </div>
  );
}
