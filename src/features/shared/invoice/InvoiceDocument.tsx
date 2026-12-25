import type { ReactNode } from "react";
import type { StoreSettings } from "@/api/retail.types";
import { formatInr, formatPercent } from "@/lib/retail";
import type { InvoiceView } from "./invoice-view";

/*
  The GST tax invoice (CGST rules, rule 46): supplier name, address and GSTIN,
  invoice number and date, buyer (and GSTIN for B2B), place of supply, HSN,
  quantity, tax rate and amounts, total. Pure markup: the same document is the
  counter's live preview and prints on A4 or 80 mm thermal (print CSS in globals.css).
*/

const PAYMENT_LABEL: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card", wallet: "Wallet", credit: "Credit (due)" };

const dateText = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "On saving");

function Label({ children }: { children: string }) {
  return <p className="text-xs text-subtle">{children}</p>;
}

/** The store details an invoice prints (the e-bill page has only these). */
export type InvoiceStore = Pick<StoreSettings, "legalName" | "gstin" | "address" | "phone">;

function Title({ view, storeName }: { view: InvoiceView; storeName: string }) {
  const title = view.isCancelled ? "TAX INVOICE — CANCELLED" : "TAX INVOICE";
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-2xl font-semibold tracking-tight text-fg">{title}</p>
        <p className="mt-1 text-xs text-muted">
          Invoice number <span className="font-medium text-fg">{view.number ?? (view.isDraft ? "assigned on saving" : "—")}</span>
        </p>
      </div>
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-control bg-primary text-lg font-semibold text-primary-fg">
        {storeName.slice(0, 1).toUpperCase()}
      </span>
    </div>
  );
}

function BilledTo({ view }: { view: InvoiceView }) {
  const buyer = view.buyer;
  return (
    <div>
      <Label>Billed to</Label>
      <p className="font-semibold text-fg">{buyer ? buyer.name || "Customer" : "Walk-in customer"}</p>
      {buyer?.address ? <p className="whitespace-pre-line text-muted">{buyer.address}</p> : null}
      {buyer ? <p className="text-muted">{buyer.phone}</p> : null}
      {buyer?.gstin ? <p className="text-muted">GSTIN {buyer.gstin}</p> : null}
    </div>
  );
}

function Parties({ view, store, storeName }: { view: InvoiceView; store: InvoiceStore; storeName: string }) {
  return (
    <div className="grid grid-cols-2 gap-4 text-xs">
      <div>
        <Label>Billed by</Label>
        <p className="font-semibold text-fg">{store.legalName || storeName}</p>
        <p className="text-muted">{store.gstin ? `GSTIN ${store.gstin}` : "GSTIN not set"}</p>
        {store.address ? <p className="whitespace-pre-line text-muted">{store.address}</p> : null}
        {store.phone ? <p className="text-muted">{store.phone}</p> : null}
      </div>
      <BilledTo view={view} />
      <div>
        <Label>Date issued</Label>
        <p className="font-semibold text-fg">{dateText(view.issuedAt)}</p>
      </div>
      <div>
        <Label>Place of supply</Label>
        <p className="font-semibold text-fg">State {view.placeOfSupply}</p>
      </div>
    </div>
  );
}

function Lines({ view }: { view: InvoiceView }) {
  return (
    <div>
      <Label>Items</Label>
      <table className="mt-1 w-full text-xs">
        <caption className="sr-only">Items</caption>
        <thead>
          <tr className="border-y border-line bg-surface-sunken text-left text-muted">
            <th className="px-2 py-1.5 font-medium">Item</th>
            <th className="px-2 py-1.5 text-right font-medium">Qty</th>
            <th className="px-2 py-1.5 text-right font-medium">GST</th>
            <th className="px-2 py-1.5 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {view.lines.map((l) => (
            <tr key={l.key} className="border-b border-line align-top">
              <td className="px-2 py-1.5">
                <span className="font-medium text-fg">{l.name}</span> <span className="text-muted">{l.variant}</span>
                <span className="block text-muted">
                  HSN {l.hsnCode} · {formatInr(l.unitPriceMinor)} each{l.discountMinor > 0 ? ` · disc. ${formatInr(l.discountMinor)}` : ""}
                </span>
                {l.offerName ? <span className="block text-muted">Offer: {l.offerName}</span> : null}
              </td>
              <td className="px-2 py-1.5 text-right text-fg tabular-nums">{l.qty}</td>
              <td className="px-2 py-1.5 text-right text-fg tabular-nums">{formatPercent(l.rateBp)}</td>
              <td className="px-2 py-1.5 text-right text-fg tabular-nums">{formatInr(l.totalMinor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function taxRows(view: InvoiceView): Array<[string, number]> {
  if (view.igstMinor > 0) return [["IGST", view.igstMinor]];
  return [
    ["CGST", view.cgstMinor],
    ["SGST", view.sgstMinor],
  ];
}

/** "Discount (Spend 3000 · coupon DIWALI10)" — what the bill offer and coupon were, when there were any. */
function discountLabel(view: InvoiceView): string {
  const parts = [view.billOfferName, view.couponCode ? `coupon ${view.couponCode}` : null].filter(Boolean);
  return parts.length > 0 ? `Discount (${parts.join(" · ")})` : "Discount";
}

function Totals({ view }: { view: InvoiceView }) {
  const rows: Array<[string, number]> = [
    ["Subtotal", view.grossMinor],
    [discountLabel(view), -view.discountMinor],
    ["Taxable value", view.taxableMinor],
    ...taxRows(view),
    ["Round off", view.roundOffMinor],
  ];
  return (
    <dl className="ml-auto flex w-full max-w-64 flex-col gap-1 text-xs">
      {rows
        .filter(([, v]) => v !== 0)
        .map(([label, v]) => (
          <div key={label} className="flex justify-between">
            <dt className="text-muted">{label}</dt>
            <dd className="text-fg tabular-nums">{formatInr(v)}</dd>
          </div>
        ))}
      <div className="flex justify-between border-t border-line pt-1.5 text-sm font-semibold text-fg">
        <dt>Grand total</dt>
        <dd className="tabular-nums">{formatInr(view.totalMinor)}</dd>
      </div>
    </dl>
  );
}

function Footer({ view }: { view: InvoiceView }) {
  return (
    <div className="flex flex-col gap-2 text-xs">
      {view.salesperson ? <p className="text-muted">Served by {view.salesperson}</p> : null}
      {view.notes ? <p className="rounded-control border border-line px-2 py-1.5 text-muted">Note: {view.notes}</p> : null}
      {view.cancelReason ? <p className="text-danger">Cancelled: {view.cancelReason}</p> : null}
      {view.payments.length > 0 ? (
        <div>
          <Label>Payment</Label>
          {view.payments.map((p, i) => (
            <p key={`${p.mode}-${i}`} className="text-fg tabular-nums">
              {PAYMENT_LABEL[p.mode] ?? p.mode}: {formatInr(p.amountMinor)}
            </p>
          ))}
        </div>
      ) : null}
      <p className="text-center text-muted">Thank you for shopping with us.</p>
    </div>
  );
}

export function InvoiceDocument({ view, store, storeName, extras }: { view: InvoiceView; store: InvoiceStore; storeName: string; extras?: ReactNode }) {
  return (
    <article
      aria-label={`Invoice ${view.number ?? "preview"}`}
      className="invoice flex flex-col gap-5 rounded-card border border-line bg-surface-raised p-6 text-fg shadow-card"
    >
      <Title view={view} storeName={storeName} />
      <Parties view={view} store={store} storeName={storeName} />
      <Lines view={view} />
      <Totals view={view} />
      <Footer view={view} />
      {extras}
    </article>
  );
}
