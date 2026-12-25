import { apiPath, request, type RequestOptions } from "@/lib/api-client";

/* Public zone: a bill opened from its e-bill link (no sign-in). Server components pass { baseUrl } (API_URL). */

export interface EBill {
  store: { name: string; legalName: string; gstin: string | null; address: string; phone: string };
  bill: {
    status: string;
    invoiceNumber: string | null;
    placeOfSupply: string;
    grossMinor: number;
    discountMinor: number;
    taxableMinor: number;
    cgstMinor: number;
    sgstMinor: number;
    igstMinor: number;
    roundOffMinor: number;
    totalMinor: number;
    currency: string;
    notes: string;
    cancelReason: string | null;
    createdAt: string;
    finalizedAt: string | null;
    lines: Array<{
      position: number;
      description: string;
      hsnCode: string;
      qty: number;
      unitPriceMinor: number;
      lineDiscountMinor: number;
      billDiscountMinor: number;
      rateBp: number;
      totalMinor: number;
    }>;
    payments: Array<{ mode: string; amountMinor: number }>;
    /** The phone is masked (******3210): the link may be forwarded. */
    customer: { name: string; phone: string; gstin: string | null; address?: string | null } | null;
    salespersonName: string | null;
  };
  expiresAt: string;
}

export const getEBill = async (slug: string, token: string, options?: RequestOptions) =>
  (await request<{ data: EBill }>(apiPath(slug, "public", `/e-bills/${encodeURIComponent(token)}`), options)).data;
