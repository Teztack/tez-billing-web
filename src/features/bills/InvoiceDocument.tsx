import type { Bill, StoreSettings } from "@/api/retail.types";
import { axesText, formatInr, formatRate } from "@/lib/retail";

/*
  The GST tax invoice (CGST rules, rule 46): supplier name, address and GSTIN,
  invoice number and date, buyer (and GSTIN for B2B), place of supply, HSN,
  quantity, taxable value, tax rate and amounts, total. Pure markup: the same
  document prints on A4 and on 80 mm thermal paper (print CSS in globals.css).
*/

const PAYMENT_LABEL: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card", wallet: "Wallet", credit: "Credit (due)" };

const joinParts = (parts: Array<string | null | undefined | false>) => parts.filter(Boolean).join(" · ");

const sellerLine = (store: StoreSettings) => joinParts([store.gstin ? `GSTIN ${store.gstin}` : "GSTIN not set", store.phone]);

function buyerLine(bill: Bill): string {
  const customer = bill.customer;
  return joinParts([
    `Place of supply: state ${bill.placeOfSupply}`,
    customer && `${customer.name || "Customer"} ${customer.phone}`,
    customer?.gstin && `Buyer GSTIN ${customer.gstin}`,
  ]);
}

const invoiceDate = (bill: Bill) => new Date(bill.finalizedAt ?? bill.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function Header({ bill, store, storeName }: { bill: Bill; store: StoreSettings; storeName: string }) {
  return (
    <header className="invoice-header flex flex-col gap-1 border-b border-line pb-3 text-center">
      <p className="text-xl font-semibold text-fg">{store.legalName || storeName}</p>
      {store.address ? <p className="whitespace-pre-line text-sm text-fg">{store.address}</p> : null}
      <p className="text-sm text-fg">{sellerLine(store)}</p>
      <p className="mt-2 font-semibold text-fg">{bill.status === "cancelled" ? "TAX INVOICE — CANCELLED" : "TAX INVOICE"}</p>
      <p className="text-sm text-fg">{joinParts([`No. ${bill.invoiceNumber ?? "—"}`, invoiceDate(bill)])}</p>
      <p className="text-sm text-fg">{buyerLine(bill)}</p>
    </header>
  );
}

function Lines({ bill }: { bill: Bill }) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Items</caption>
      <thead>
        <tr className="border-b border-line text-left">
          <th className="py-1">Item</th>
          <th className="py-1 text-right">Qty</th>
          <th className="py-1 text-right">Rate</th>
          <th className="py-1 text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        {bill.lines.map((l) => (
          <tr key={l.position} className="border-b border-line align-top">
            <td className="py-1">
              {l.description.split(" · ")[0]} {axesText(l.axes)}
              <span className="block text-xs">
                HSN {l.hsnCode} · GST {formatRate(l.rateBp)} · MRP {formatInr(l.mrpMinor)}
                {l.lineDiscountMinor + l.billDiscountMinor > 0 ? ` · disc. ${formatInr(l.lineDiscountMinor + l.billDiscountMinor)}` : ""}
              </span>
            </td>
            <td className="py-1 text-right">{l.qty}</td>
            <td className="py-1 text-right">{formatInr(l.unitPriceMinor)}</td>
            <td className="py-1 text-right">{formatInr(l.totalMinor)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Totals({ bill }: { bill: Bill }) {
  const rows: Array<[string, number]> = [
    ["Items value", bill.grossMinor],
    ["Discount", -bill.discountMinor],
    ["Taxable value", bill.taxableMinor],
    ...(bill.igstMinor > 0
      ? [["IGST", bill.igstMinor] as [string, number]]
      : [["CGST", bill.cgstMinor] as [string, number], ["SGST", bill.sgstMinor] as [string, number]]),
    ["Round off", bill.roundOffMinor],
  ];
  return (
    <dl className="flex flex-col gap-0.5 text-sm">
      {rows
        .filter(([, v]) => v !== 0)
        .map(([label, v]) => (
          <div key={label} className="flex justify-between">
            <dt>{label}</dt>
            <dd>{formatInr(v)}</dd>
          </div>
        ))}
      <div className="flex justify-between border-t border-line pt-1 text-base font-semibold">
        <dt>Total</dt>
        <dd>{formatInr(bill.totalMinor)}</dd>
      </div>
      {bill.payments.map((p, i) => (
        <div key={`${p.mode}-${i}`} className="flex justify-between">
          <dt>{PAYMENT_LABEL[p.mode] ?? p.mode}</dt>
          <dd>{formatInr(p.amountMinor)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function InvoiceDocument({ bill, store, storeName }: { bill: Bill; store: StoreSettings; storeName: string }) {
  return (
    <article aria-label={`Invoice ${bill.invoiceNumber ?? ""}`} className="invoice flex flex-col gap-3 rounded-card border border-line bg-surface p-4 text-fg">
      <Header bill={bill} store={store} storeName={storeName} />
      <Lines bill={bill} />
      <Totals bill={bill} />
      {bill.notes ? <p className="text-sm">Note: {bill.notes}</p> : null}
      {bill.cancelReason ? <p className="text-sm text-danger">Cancelled: {bill.cancelReason}</p> : null}
      <p className="text-center text-xs text-muted">Thank you for shopping with us.</p>
    </article>
  );
}
