import { listCustomers, searchItems } from "@/api/account/billing.api";
import { findBillsForReturn } from "@/api/account/returns.api";
import { listPurchases, listSuppliers } from "@/api/admin/purchases.api";
import { listStock } from "@/api/admin/stock.api";
import { axesText, formatInr } from "@/lib/retail";

/*
  What a search box suggests while someone types: customers, items, stock, bills, suppliers and purchases, each a
  short list of records that open with one click. The list pages use one source each; the global search (Ctrl+K)
  asks them all at once. A source that fails (a cashier asking for suppliers) simply suggests nothing.
*/

export interface Suggestion {
  id: string;
  label: string;
  hint?: string;
  href: string;
}

export type Source = (slug: string, q: string) => Promise<Suggestion[]>;

const FEW = 6;
const BILL_MIN = 3;
const dateText = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "");

export const customerSource: Source = async (slug, q) =>
  (await listCustomers(slug, { q })).data.slice(0, FEW).map((c) => ({
    id: c.id,
    label: c.name || c.phone,
    hint: [c.name ? c.phone : null, c.creditDueMinor > 0 ? `owes ${formatInr(c.creditDueMinor)}` : null].filter(Boolean).join(" · "),
    href: `/customers/${c.id}`,
  }));

export const itemSource: Source = async (slug, q) =>
  (await searchItems(slug, q)).slice(0, FEW).map((i) => ({
    id: i.id,
    label: `${i.styleName} ${axesText(i.axes)}`.trim(),
    hint: `${i.sku} · ${formatInr(i.priceMinor)}`,
    href: `/catalog/${i.styleId}`,
  }));

export const stockSource: Source = async (slug, q) =>
  (await listStock(slug, { q })).data.slice(0, FEW).map((r) => ({
    id: r.variantId,
    label: `${r.styleName} ${axesText(r.axes)}`.trim(),
    hint: `${r.sku} · ${r.onHand} on hand`,
    href: `/stock/${r.variantId}`,
  }));

export const billSource: Source = async (slug, q) =>
  q.trim().length < BILL_MIN
    ? []
    : (await findBillsForReturn(slug, q)).slice(0, FEW).map((b) => ({
        id: b.id,
        label: b.invoiceNumber ?? "Held bill",
        hint: `${dateText(b.finalizedAt)} · ${formatInr(b.totalMinor)}`,
        href: `/bills/${b.id}`,
      }));

export const supplierSource: Source = async (slug, q) =>
  (await listSuppliers(slug, { q })).data.slice(0, FEW).map((s) => ({
    id: s.id,
    label: s.name,
    hint: s.gstin ?? s.phone ?? undefined,
    href: `/suppliers/${s.id}`,
  }));

export const purchaseSource: Source = async (slug, q) =>
  (await listPurchases(slug, { q })).data.slice(0, FEW).map((p) => ({
    id: p.id,
    label: `${p.supplierName} · ${p.supplierInvoiceNumber}`,
    hint: `${p.number} · ${formatInr(p.totalMinor)}`,
    href: `/purchases/${p.id}`,
  }));

/** A source that never throws: a failure (no access, offline) suggests nothing. */
export const safely =
  (source: Source): Source =>
  async (slug, q) => {
    try {
      return await source(slug, q);
    } catch {
      return [];
    }
  };
