"use client";

import type { EBill } from "@/api/public/e-bill.api";
import { PrintIcon } from "@/assets/icons";
import { Button } from "@/components/ui";
import { InvoiceDocument } from "@/features/shared/invoice/InvoiceDocument";
import { invoiceFromEBill } from "@/features/shared/invoice/invoice-view";

/*
  The bill a customer opens from the link in their WhatsApp message: the same GST invoice the store printed,
  to keep, print or save as PDF. No sign-in; the link expires (the date is shown).
*/

const dateText = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

export function EBillPage({ eBill }: { eBill: EBill }) {
  const { store, bill } = eBill;
  return (
    <div className="paper-a4 mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-fg">Your bill from {store.name}</h1>
          <p className="text-sm text-muted">
            {bill.invoiceNumber ? `Invoice ${bill.invoiceNumber}` : "Invoice"} · this link works until {dateText(eBill.expiresAt)}
          </p>
        </div>
        <Button icon={PrintIcon} variant="secondary" onPress={() => window.print()}>
          Print or save as PDF
        </Button>
      </div>
      <InvoiceDocument view={invoiceFromEBill(bill)} store={store} storeName={store.name} />
    </div>
  );
}
