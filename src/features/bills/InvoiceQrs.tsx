"use client";

import { useQuery } from "@tanstack/react-query";
import { createBillLink } from "@/api/account/billing.api";
import type { Bill, StoreSettings } from "@/api/retail.types";
import { QrCode } from "@/components/ui";
import { formatInr } from "@/lib/retail";
import { upiPayLink } from "@/lib/upi";

/*
  The QR codes printed at the foot of an invoice (ADR-0005): the e-bill (the customer keeps and shares the bill
  online) and, while money is still owed on it, a UPI QR for that amount.
*/

const QR_SIZE = 104;

function useEBillLink(slug: string, bill: Bill) {
  return useQuery({
    queryKey: ["bill-link", slug, bill.id],
    queryFn: () => createBillLink(slug, bill.id),
    enabled: bill.status === "final",
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });
}

function Labelled({ value, label, caption }: { value: string; label: string; caption: string }) {
  return (
    <figure className="flex flex-col items-center gap-1">
      <QrCode value={value} label={label} size={QR_SIZE} />
      <figcaption className="text-center text-xs text-muted">{caption}</figcaption>
    </figure>
  );
}

export function InvoiceQrs({ slug, bill, store, storeName }: { slug: string; bill: Bill; store: StoreSettings; storeName: string }) {
  const link = useEBillLink(slug, bill);
  const owed = bill.creditMinor;
  const upi =
    store.upiId && owed > 0
      ? upiPayLink({ upiId: store.upiId, payeeName: storeName, amountMinor: owed, note: `Bill ${bill.invoiceNumber ?? ""}`.trim() })
      : null;
  if (!link.data && !upi) return null;
  return (
    <div className="flex flex-wrap justify-center gap-8 border-t border-dashed border-line pt-4">
      {link.data ? <Labelled value={link.data.url} label="QR code: open this bill online" caption="Scan for your e-bill" /> : null}
      {upi ? <Labelled value={upi} label={`UPI QR to pay ${formatInr(owed)}`} caption={`Scan to pay ${formatInr(owed)} by UPI`} /> : null}
    </div>
  );
}
