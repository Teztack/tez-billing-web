import type { Offer, OfferInput, OfferRule, OfferTarget } from "@/api/admin/offers.api";
import { formatInr, parsePercent, parseRupees } from "@/lib/retail";

/*
  The offer form as plain state, turned into what the API takes (or a reason it can't be), and offers
  described in words for the list ("Buy 2 get 1 free · Kurta"). Pure, so it is tested without a browser.
*/

export type OfferKind = OfferRule["kind"];
export type AppliesTo = "all" | "category" | "brand";

export interface OfferForm {
  name: string;
  kind: OfferKind;
  isPercent: boolean;
  amount: string;
  buyQty: string;
  getQty: string;
  getPercent: string;
  bundleQty: string;
  bundlePrice: string;
  minSpend: string;
  maxDiscount: string;
  appliesTo: AppliesTo;
  appliesValue: string;
  couponCode: string;
  maxUses: string;
  startsOn: string;
  endsOn: string;
}

export const KIND_LABEL: Record<OfferKind, string> = {
  item_discount: "% or ₹ off items",
  buy_x_get_y: "Buy X get Y",
  bundle: "Bundle (N for ₹)",
  bill_discount: "Spend and save on the bill",
};

export const emptyOfferForm = (today: string): OfferForm => ({
  name: "",
  kind: "item_discount",
  isPercent: true,
  amount: "",
  buyQty: "2",
  getQty: "1",
  getPercent: "100",
  bundleQty: "3",
  bundlePrice: "",
  minSpend: "",
  maxDiscount: "",
  appliesTo: "all",
  appliesValue: "",
  couponCode: "",
  maxUses: "",
  startsOn: today,
  endsOn: "",
});

type Result<T> = { value: T } | { error: string };

const count = (text: string): number | null => (/^\d+$/.test(text.trim()) && Number(text) > 0 ? Number(text) : null);

function discountOf(form: OfferForm): Result<{ kind: "percent" | "flat"; value: number }> {
  const value = form.isPercent ? parsePercent(form.amount) : parseRupees(form.amount);
  if (value === null || value <= 0) return { error: form.isPercent ? "Enter a percent from 1 to 100" : "Enter an amount in rupees" };
  return { value: { kind: form.isPercent ? "percent" : "flat", value } };
}

function buyGetRule(form: OfferForm): Result<OfferRule> {
  const buyQty = count(form.buyQty);
  const getQty = count(form.getQty);
  const pct = parsePercent(form.getPercent);
  if (!buyQty || !getQty) return { error: "Enter how many to buy and how many they get" };
  if (pct === null || pct <= 0) return { error: "Enter the discount on the items they get (100 = free)" };
  return { value: { kind: "buy_x_get_y", buyQty, getQty, getPercentBp: pct } };
}

function bundleRule(form: OfferForm): Result<OfferRule> {
  const qty = count(form.bundleQty);
  const priceMinor = parseRupees(form.bundlePrice);
  if (!qty || qty < 2) return { error: "A bundle needs at least 2 pieces" };
  if (priceMinor === null) return { error: "Enter the bundle price" };
  return { value: { kind: "bundle", qty, priceMinor } };
}

function billRule(form: OfferForm): Result<OfferRule> {
  const discount = discountOf(form);
  if ("error" in discount) return discount;
  const minSpendMinor = form.minSpend.trim() ? parseRupees(form.minSpend) : 0;
  const maxDiscountMinor = form.maxDiscount.trim() ? parseRupees(form.maxDiscount) : null;
  if (minSpendMinor === null) return { error: "Enter the minimum spend in rupees" };
  if (form.maxDiscount.trim() && !maxDiscountMinor) return { error: "Enter the most it can take off, in rupees" };
  return { value: { kind: "bill_discount", minSpendMinor, discount: discount.value, maxDiscountMinor } };
}

function ruleOf(form: OfferForm): Result<OfferRule> {
  switch (form.kind) {
    case "item_discount": {
      const discount = discountOf(form);
      return "error" in discount ? discount : { value: { kind: "item_discount", discount: discount.value } };
    }
    case "buy_x_get_y":
      return buyGetRule(form);
    case "bundle":
      return bundleRule(form);
    case "bill_discount":
      return billRule(form);
  }
}

function targetOf(form: OfferForm): Result<OfferTarget | null> {
  if (form.kind === "bill_discount" || form.appliesTo === "all") return { value: null };
  if (!form.appliesValue.trim()) return { error: `Enter the ${form.appliesTo} the offer is for` };
  return { value: { attribute: { key: form.appliesTo, value: form.appliesValue.trim() } } };
}

function whenAndCodeProblem(form: OfferForm): string | null {
  if (form.endsOn && form.endsOn < form.startsOn) return "The offer ends before it starts";
  const code = form.couponCode.trim().toUpperCase();
  return code && !/^[A-Z0-9-]{3,30}$/.test(code) ? "A coupon code is 3–30 letters, digits or dashes" : null;
}

/** What the API takes, or what is missing. */
export function toOfferInput(form: OfferForm): Result<OfferInput> {
  if (!form.name.trim()) return { error: "Give the offer a name customers will recognise" };
  const rule = ruleOf(form);
  if ("error" in rule) return rule;
  const target = targetOf(form);
  if ("error" in target) return target;
  const problem = whenAndCodeProblem(form);
  if (problem) return { error: problem };
  const code = form.couponCode.trim().toUpperCase();
  return {
    value: {
      name: form.name.trim(),
      rule: rule.value,
      target: target.value,
      couponCode: code || null,
      maxUses: code ? count(form.maxUses) : null,
      startsOn: form.startsOn,
      endsOn: form.endsOn || null,
    },
  };
}

const PERCENT_BP = 100;
const FREE_BP = 10_000;
const pct = (bp: number) => `${bp / PERCENT_BP}%`;
const off = (d: { kind: "percent" | "flat"; value: number }) => (d.kind === "percent" ? `${pct(d.value)} off` : `${formatInr(d.value)} off`);

/** The offer in words: "20% off", "Buy 2 get 1 free", "3 for ₹2,499", "Spend ₹3,000, get ₹300 off". */
export function ruleText(rule: OfferRule): string {
  switch (rule.kind) {
    case "item_discount":
      return rule.discount.kind === "percent" ? off(rule.discount) : `${off(rule.discount)} each`;
    case "buy_x_get_y":
      return `Buy ${rule.buyQty} get ${rule.getQty} ${rule.getPercentBp >= FREE_BP ? "free" : `at ${pct(rule.getPercentBp)} off`}`;
    case "bundle":
      return `${rule.qty} for ${formatInr(rule.priceMinor)}`;
    case "bill_discount": {
      const cap = rule.maxDiscountMinor ? ` (up to ${formatInr(rule.maxDiscountMinor)})` : "";
      const spend = rule.minSpendMinor > 0 ? `Spend ${formatInr(rule.minSpendMinor)}, get ` : "";
      return `${spend}${off(rule.discount)} the bill${cap}`;
    }
  }
}

export function targetText(offer: Pick<Offer, "rule" | "target">): string {
  if (offer.rule.kind === "bill_discount") return "The whole bill";
  if (!offer.target) return "Everything";
  if (offer.target.attribute) return `${offer.target.attribute.key === "brand" ? "Brand" : "Category"}: ${offer.target.attribute.value}`;
  return `${offer.target.styleIds?.length ?? 0} styles`;
}

const rupeeText = (minor: number | null) => (minor ? String(minor / PERCENT_BP) : "");

/** The rule's own fields in the form. */
function ruleFields(rule: OfferRule): Partial<OfferForm> {
  switch (rule.kind) {
    case "item_discount":
      return { isPercent: rule.discount.kind === "percent", amount: String(rule.discount.value / PERCENT_BP) };
    case "buy_x_get_y":
      return { buyQty: String(rule.buyQty), getQty: String(rule.getQty), getPercent: String(rule.getPercentBp / PERCENT_BP) };
    case "bundle":
      return { bundleQty: String(rule.qty), bundlePrice: rupeeText(rule.priceMinor) };
    case "bill_discount":
      return {
        isPercent: rule.discount.kind === "percent",
        amount: String(rule.discount.value / PERCENT_BP),
        minSpend: rupeeText(rule.minSpendMinor),
        maxDiscount: rupeeText(rule.maxDiscountMinor),
      };
  }
}

function targetFields(target: OfferTarget | null): Pick<OfferForm, "appliesTo" | "appliesValue"> {
  const attribute = target?.attribute;
  if (!attribute) return { appliesTo: "all", appliesValue: "" };
  return { appliesTo: attribute.key === "brand" ? "brand" : "category", appliesValue: attribute.value };
}

/** An offer back into the form, to edit it. */
export function formOf(offer: Offer): OfferForm {
  return {
    ...emptyOfferForm(offer.startsOn),
    name: offer.name,
    kind: offer.rule.kind,
    ...ruleFields(offer.rule),
    ...targetFields(offer.target),
    couponCode: offer.couponCode ?? "",
    maxUses: offer.maxUses ? String(offer.maxUses) : "",
    endsOn: offer.endsOn ?? "",
  };
}
