import type { CartLine, Discount, LookupItem, Payment } from "@/api/retail.types";

/*
  The counter's cart: pure state, so the rules are tested without a browser.
  Scanning the same item again adds one to its line (the usual POS behaviour).
*/

export interface CartItem {
  item: LookupItem;
  qty: number;
  discount?: Discount;
}

export interface CartState {
  items: CartItem[];
  billDiscount?: Discount;
  /** A coupon typed at the counter (ADR-0010); empty: none. */
  couponCode: string;
  customerPhone: string;
  customerName: string;
  /** A business buyer's GSTIN (B2B invoice); empty for walk-in customers. */
  customerGstin: string;
  /** Optional, printed on the invoice and kept on the customer. */
  customerAddress?: string;
  placeOfSupply?: string;
  notes: string;
  /** Who made the sale, when it was not the cashier. */
  salespersonUserId?: string;
  /** Set when a held bill was resumed: finalizing replaces it. */
  heldBillId?: string;
  /** Set when an old bill was copied ("Duplicate bill"): the new bill points back at it. */
  sourceBillId?: string;
}

export type CartAction =
  | { type: "add"; item: LookupItem }
  | { type: "setQty"; variantId: string; qty: number }
  | { type: "remove"; variantId: string }
  | { type: "lineDiscount"; variantId: string; discount?: Discount }
  | { type: "billDiscount"; discount?: Discount }
  | { type: "coupon"; code: string }
  | { type: "customer"; phone: string; name: string }
  | { type: "gstin"; gstin: string }
  | { type: "address"; address: string }
  | { type: "salesperson"; userId?: string }
  | { type: "notes"; notes: string }
  | { type: "resume"; state: CartState }
  | { type: "clear" };

export const EMPTY_CART: CartState = { items: [], couponCode: "", customerPhone: "", customerName: "", customerGstin: "", notes: "" };

const MAX_QTY = 9999;

const updateLine = (state: CartState, variantId: string, change: (line: CartItem) => CartItem): CartState => ({
  ...state,
  items: state.items.map((line) => (line.item.id === variantId ? change(line) : line)),
});

function addItem(state: CartState, item: LookupItem): CartState {
  const existing = state.items.find((line) => line.item.id === item.id);
  if (existing) return updateLine(state, item.id, (line) => ({ ...line, qty: Math.min(line.qty + 1, MAX_QTY) }));
  return { ...state, items: [...state.items, { item, qty: 1 }] };
}

const removeLine = (state: CartState, variantId: string): CartState => ({ ...state, items: state.items.filter((line) => line.item.id !== variantId) });

function setQty(state: CartState, variantId: string, qty: number): CartState {
  if (qty < 1) return removeLine(state, variantId);
  return updateLine(state, variantId, (line) => ({ ...line, qty: Math.min(Math.floor(qty), MAX_QTY) }));
}

type Handlers = { [K in CartAction["type"]]: (state: CartState, action: Extract<CartAction, { type: K }>) => CartState };

const HANDLERS: Handlers = {
  add: (state, a) => addItem(state, a.item),
  setQty: (state, a) => setQty(state, a.variantId, a.qty),
  remove: (state, a) => removeLine(state, a.variantId),
  lineDiscount: (state, a) => updateLine(state, a.variantId, (line) => ({ ...line, discount: a.discount })),
  billDiscount: (state, a) => ({ ...state, billDiscount: a.discount }),
  coupon: (state, a) => ({ ...state, couponCode: a.code.trim().toUpperCase() }),
  customer: (state, a) => ({ ...state, customerPhone: a.phone, customerName: a.name }),
  gstin: (state, a) => ({ ...state, customerGstin: a.gstin.toUpperCase() }),
  address: (state, a) => ({ ...state, customerAddress: a.address }),
  salesperson: (state, a) => ({ ...state, salespersonUserId: a.userId }),
  notes: (state, a) => ({ ...state, notes: a.notes }),
  resume: (_state, a) => a.state,
  clear: () => EMPTY_CART,
};

export function cartReducer(state: CartState, action: CartAction): CartState {
  const handle = HANDLERS[action.type] as (state: CartState, action: CartAction) => CartState;
  return handle(state, action);
}

/** The lines the API prices. */
export const cartLines = (state: CartState): CartLine[] =>
  state.items.map((line) => ({ variantId: line.item.id, qty: line.qty, ...(line.discount ? { discount: line.discount } : {}) }));

/** Payments the cashier entered that add up to `totalMinor`; cash covers whatever is left. */
export function settle(totalMinor: number, entered: readonly Payment[]): { payments: Payment[]; remainingMinor: number } {
  const payments = entered.filter((p) => p.amountMinor > 0);
  const paid = payments.reduce((a, p) => a + p.amountMinor, 0);
  return { payments, remainingMinor: totalMinor - paid };
}
