import type { Site } from "@/api/types";
import type { LookupItem, StoreSettings } from "@/api/retail.types";

/*
  Mock data shaped exactly like the API (see the API repo's openapi.snapshot.json).
  Two tenants with overlapping names, like the API's seed, so isolation bugs show.
  Logins: owner@acme.test / password-1234.
*/

export const PASSWORD = "password-1234";
/** The one reset link the mock API accepts (/reset-password?token=…). */
export const RESET_TOKEN = "mock-reset-token";

export const SITES: Record<string, Site> = {
  acme: { id: "t-acme", slug: "acme", name: "Acme Inc", status: "active", timezone: "Asia/Kolkata" },
  globex: { id: "t-globex", slug: "globex", name: "Globex Corp", status: "active", timezone: "Asia/Kolkata" },
  // Single-tenant apps call /api/public/... (no slug): served as this site
  "": { id: "t-single", slug: "", name: "Tezretail Web", status: "active", timezone: "UTC" },
};

export const USERS = [{ id: "u-owner", name: "Ada Owner", email: "owner@acme.test" }];

/** The store's staff, for the salesperson picker. */
export const STAFF = [
  { userId: "u-owner", name: "Ada Owner" },
  { userId: "u-ravi", name: "Ravi Kumar" },
];

const KURTA = {
  styleId: "s-krt",
  styleCode: "KRT-101",
  styleName: "Cotton Kurta",
  hsnCode: "6211",
  attributes: { category: "Kurta", brand: "Tez" },
  currency: "INR",
  mrpMinor: 149_900,
  priceMinor: 129_900,
};

/** The catalog the counter can scan: a kurta in two sizes. */
export const ITEMS: LookupItem[] = [
  { ...KURTA, id: "v-krt-m", sku: "KRT101-M-NAVY", barcode: "2000000000015", axes: { size: "M", color: "Navy" } },
  { ...KURTA, id: "v-krt-l", sku: "KRT101-L-NAVY", barcode: "2000000000022", axes: { size: "L", color: "Navy" } },
];

export const STORE_SETTINGS: StoreSettings = {
  legalName: "Acme Fashions",
  gstin: "33AAACB1234C1Z5",
  stateCode: "33",
  address: "12 Anna Salai, Chennai",
  phone: "044 1234 5678",
  pricingMode: "inclusive",
  invoicePrefix: "ACM",
  cashierMaxDiscountBp: 1000,
  managerMaxDiscountBp: 3000,
  allowNegativeStock: true,
  returnWindowDays: 7,
  exchangeWindowDays: 30,
  allowSaleItemRefunds: false,
  whatsappAutoSend: false,
  upiId: "acmefashions@okaxis",
};
