import type { StockMovementEntry } from "@/api/admin/stock.api";

/* Words for stock movements, and where each one's document lives in the app. */

const KIND: Record<string, string> = {
  purchase: "Purchase",
  sale: "Sale",
  sale_cancel: "Bill cancelled",
  return: "Customer return",
  opening: "Opening stock",
  purchase_cancel: "Purchase cancelled",
  purchase_return: "Returned to supplier",
};

const ADJUSTMENT: Record<string, string> = { damaged: "Damaged", lost: "Lost", found: "Found", count: "Stock count", other: "Adjustment" };

export function movementLabel(entry: Pick<StockMovementEntry, "kind" | "note">): string {
  if (entry.kind === "adjustment") return ADJUSTMENT[entry.note] ?? "Adjustment";
  return KIND[entry.kind] ?? entry.kind;
}

const HREF: Record<string, (id: string) => string> = {
  bill: (id) => `/bills/${id}`,
  purchase: (id) => `/purchases/${id}`,
  credit_note: (id) => `/returns/${id}`,
};

/** The page of the bill, purchase or credit note behind a movement, when there is one. */
export function movementHref(entry: Pick<StockMovementEntry, "refType" | "refId">): string | null {
  if (!entry.refType || !entry.refId) return null;
  return HREF[entry.refType]?.(entry.refId) ?? null;
}

/** +3 / −2 */
export const signedQty = (qty: number): string => (qty > 0 ? `+${qty}` : `−${-qty}`);
