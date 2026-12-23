/* Retail shapes the backend returns (API repo: docs/API.md, openapi.snapshot.json). Money is integer paise. */

export type AttributeValue = string | number | boolean;
export type Axes = Record<string, AttributeValue>;

export interface AttributeDefinition {
  id: string;
  key: string;
  label: string;
  type: "text" | "number" | "enum" | "boolean";
  level: "style" | "variant";
  isAxis: boolean;
  isRequired: boolean;
  options: string[];
  domain: string;
  sortOrder: number;
}

export interface Variant {
  id: string;
  styleId: string;
  sku: string;
  barcode: string;
  axes: Axes;
  mrpMinor: number;
  priceMinor: number;
  costMinor?: number;
}

export interface Style {
  id: string;
  code: string;
  name: string;
  hsnCode: string;
  attributes: Axes;
  mrpMinor: number;
  priceMinor: number;
  costMinor?: number;
  currency: string;
  showOnWebsite: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StyleWithVariants = Style & { variants: Variant[] };

/** A counter search hit: the variant with the style fields a bill line needs. */
export interface LookupItem extends Variant {
  styleCode: string;
  styleName: string;
  hsnCode: string;
  attributes: Axes;
  currency: string;
}

export interface Discount {
  kind: "percent" | "flat";
  /** percent: basis points (1000 = 10%); flat: paise. */
  value: number;
}

export interface CartLine {
  variantId: string;
  qty: number;
  discount?: Discount;
}

export interface QuoteLine {
  variantId: string;
  sku: string;
  description: string;
  hsnCode: string;
  qty: number;
  mrpMinor: number;
  unitPriceMinor: number;
  onHand: number;
  isShort: boolean;
  /** The offer that discounted this line (ADR-0010), if any. */
  offerName: string | null;
  grossMinor: number;
  netMinor: number;
  lineDiscountMinor: number;
  billDiscountMinor: number;
  taxableMinor: number;
  rateBp: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalMinor: number;
}

export interface Totals {
  grossMinor: number;
  discountMinor: number;
  taxableMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  roundOffMinor: number;
  totalMinor: number;
}

export interface Quote extends Totals {
  lines: QuoteLine[];
  discountBp: number;
  needsApproval: boolean;
  pricingMode: string;
  /** The spend-and-save offer on the bill, if one applies. */
  billOffer: { offerId: string; offerName: string; discountMinor: number } | null;
  /** The coupon applied (upper case). */
  couponCode: string | null;
}

/** credit_note: paid from a credit note's balance (exchanges); the payment's reference is the note's number. */
export type PaymentMode = "cash" | "upi" | "card" | "wallet" | "credit" | "credit_note";

export interface Payment {
  mode: PaymentMode;
  amountMinor: number;
  reference?: string;
}

export interface Customer {
  id: string;
  phone: string;
  name: string;
  email: string | null;
  gstin: string | null;
  stateCode: string | null;
  /** Optional, printed under the buyer on the invoice. */
  address: string | null;
  /** What they owe; below zero = an advance they paid. */
  creditDueMinor: number;
  /** 0 = no limit. */
  creditLimitMinor: number;
  openingBalanceMinor: number;
  isArchived: boolean;
}

export interface BillLine {
  position: number;
  /** The catalog item; null only on bills brought in from before Tezretail. */
  variantId: string | null;
  sku: string;
  description: string;
  hsnCode: string;
  axes: Axes;
  qty: number;
  mrpMinor: number;
  unitPriceMinor: number;
  discountKind: string | null;
  discountValue: number | null;
  offerId: string | null;
  offerName: string | null;
  lineDiscountMinor: number;
  billDiscountMinor: number;
  taxableMinor: number;
  rateBp: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalMinor: number;
}

export interface BillSummary extends Totals {
  id: string;
  status: "held" | "final" | "cancelled";
  invoiceNumber: string | null;
  counter: string;
  customerId: string | null;
  salespersonUserId?: string | null;
  sourceBillId?: string | null;
  cashierUserId: string;
  approvedByUserId: string | null;
  placeOfSupply: string;
  billDiscountKind: "percent" | "flat" | null;
  billDiscountValue: number | null;
  paidMinor: number;
  creditMinor: number;
  currency: string;
  notes: string;
  cancelReason: string | null;
  createdAt: string;
  finalizedAt: string | null;
  cancelledAt: string | null;
  /** The phone that issued it offline (its own invoice series); null when made online. */
  deviceId: string | null;
  /** Why an owner should look at it: an offline discount or udhar past a limit. */
  reviewNote: string | null;
  isReviewNeeded: boolean;
  reviewedAt: string | null;
  /** The bill offer (spend-and-save) and coupon. */
  offerName: string | null;
  couponCode: string | null;
  /** Brought in from before Tezretail (its own number and date): no stock or cash moved, left out of GST reports. */
  isImported: boolean;
}

export interface Bill extends BillSummary {
  lines: BillLine[];
  payments: Array<{ mode: PaymentMode; amountMinor: number; reference: string }>;
  customer: Customer | null;
  cashierName: string;
  salespersonName: string | null;
}

export interface StaffMember {
  userId: string;
  name: string;
}

export interface LedgerEntry {
  kind: "opening" | "bill" | "payment";
  id: string;
  at: string;
  /** bill: the invoice number; payment: cash, upi or card. */
  label: string;
  reference: string;
  /** + raises what the customer owes, − lowers it. */
  amountMinor: number;
  /** A cancelled bill or a voided payment: shown, not counted. */
  isCancelled: boolean;
  /** payment: RCPT/… when it has one. */
  receiptNumber: string | null;
  voidReason: string | null;
}

export interface CustomerLedger {
  customer: Customer;
  entries: LedgerEntry[];
}

export type CreditPaymentMode = "cash" | "upi" | "card";

export interface StoreSettings {
  legalName: string;
  gstin: string | null;
  stateCode: string;
  address: string;
  phone: string;
  pricingMode: "inclusive" | "exclusive";
  invoicePrefix: string;
  cashierMaxDiscountBp: number;
  managerMaxDiscountBp: number;
  allowNegativeStock: boolean;
  /** Return policy: refunds within these days, exchanges within those; sale items refundable or exchange only. */
  returnWindowDays: number;
  exchangeWindowDays: number;
  allowSaleItemRefunds: boolean;
  /** Send each bill to the customer on WhatsApp as soon as it is saved (when the store's number is set up). */
  whatsappAutoSend: boolean;
  /** The store's UPI ID (name@bank) for the pay QR; null until set. */
  upiId: string | null;
}

export interface BillInput {
  action: "hold" | "finalize";
  lines: CartLine[];
  billDiscount?: Discount;
  placeOfSupply?: string;
  couponCode?: string;
  heldBillId?: string;
  customer?: { phone: string; name?: string; gstin?: string; stateCode?: string; address?: string };
  counter?: string;
  salespersonUserId?: string;
  /** The bill this one copies ("Duplicate bill"). */
  sourceBillId?: string;
  notes?: string;
  payments?: Payment[];
  /** A manager's PIN when the discount is over the cashier's limit. */
  approval?: { pin: string };
}
