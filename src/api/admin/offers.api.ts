import { apiPath, request } from "@/lib/api-client";
import type { Discount } from "../retail.types";

/* Admin zone — owners / managers: offers at the counter (API ADR-0010). */

export type OfferRule =
  | { kind: "item_discount"; discount: Discount }
  | { kind: "buy_x_get_y"; buyQty: number; getQty: number; getPercentBp: number }
  | { kind: "bundle"; qty: number; priceMinor: number }
  | { kind: "bill_discount"; minSpendMinor: number; discount: Discount; maxDiscountMinor: number | null };

export interface OfferTarget {
  attribute?: { key: string; value: string };
  styleIds?: string[];
}

export interface OfferInput {
  name: string;
  rule: OfferRule;
  /** null: every item. */
  target?: OfferTarget | null;
  couponCode?: string | null;
  maxUses?: number | null;
  startsOn: string;
  endsOn?: string | null;
}

export interface Offer extends Required<Omit<OfferInput, "target">> {
  id: string;
  target: OfferTarget | null;
  uses: number;
  isArchived: boolean;
  createdAt: string;
}

const send = (method: string, body: unknown = {}) => ({ method, body: JSON.stringify(body) });

export const listOffers = async (slug: string, includeArchived = false) =>
  (await request<{ data: Offer[] }>(apiPath(slug, "admin", `/offers${includeArchived ? "?includeArchived=true" : ""}`))).data;

export const createOffer = async (slug: string, input: OfferInput) =>
  (await request<{ data: Offer }>(apiPath(slug, "admin", "/offers"), send("POST", input))).data;

export const updateOffer = async (slug: string, id: string, input: OfferInput) =>
  (await request<{ data: Offer }>(apiPath(slug, "admin", `/offers/${encodeURIComponent(id)}`), send("PATCH", input))).data;

/** Stop an offer, or start it again. */
export const setOfferArchived = async (slug: string, id: string, isArchived: boolean) =>
  (await request<{ data: Offer }>(apiPath(slug, "admin", `/offers/${encodeURIComponent(id)}/${isArchived ? "archive" : "restore"}`), send("POST"))).data;
