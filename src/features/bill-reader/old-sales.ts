import { parseRupees } from "@/lib/retail";
import { readBill, toMinor } from "./bill-text";

/*
  Old sales from before Tezretail, read from paper: a sale bill (brought in as an imported bill — its own number
  and date, nothing moved) or a dues register (each customer's udhar → their opening balance). Read, then
  reviewed as editable text, then checked into what the API takes. Pure: tested without a browser.
*/

const MOBILE = /(?:\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5})\b/;
const NAME_LABEL = /\b(?:customer|name|to|m\/s|buyer|bill\s*to)\s*[:.-]\s*([A-Za-z][A-Za-z .']{1,60})/i;
const AMOUNT = /\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?/g;
const DEFAULT_GST_BP = 500;
const PAISE = 100;

const PHONE_DIGITS = 10;
const digitsOf = (text: string) => text.replace(/\D/g, "").slice(-PHONE_DIGITS);
const rupeeText = (minor: number | null) => (minor === null ? "" : String(minor / PAISE));

/** The first Indian mobile number in the text (10 digits), or null. */
export function findMobile(text: string): string | null {
  const m = MOBILE.exec(text);
  return m?.[1] ? digitsOf(m[1]) : null;
}

/** "Customer: Priya Kumar" → "Priya Kumar". */
export const findName = (text: string): string =>
  NAME_LABEL.exec(text)?.[1]
    ?.replace(/\s+(ph|mob|mobile|phone)\b.*$/i, "")
    .trim() ?? "";

export interface OldLine {
  key: string;
  description: string;
  hsnCode: string;
  qty: string;
  rate: string;
  gstBp: number;
  /** The line's amount as printed (rupees); blank: quantity × rate. */
  amount: string;
}

export interface OldBillDraft {
  invoiceNumber: string;
  date: string;
  customerPhone: string;
  customerName: string;
  total: string;
  lines: OldLine[];
}

export function oldBillDraft(text: readonly string[], today: string): OldBillDraft {
  const read = readBill(text);
  const all = text.join("\n");
  return {
    invoiceNumber: read.invoiceNumber ?? "",
    date: read.date ?? today,
    customerPhone: findMobile(all) ?? "",
    customerName: findName(all),
    total: rupeeText(read.totalMinor),
    lines: read.lines.map((l, i) => ({
      key: `old-${i}`,
      description: l.description,
      hsnCode: l.hsnCode ?? "",
      qty: l.qty === null ? "1" : String(l.qty),
      rate: rupeeText(l.rateMinor),
      gstBp: l.gstBp ?? DEFAULT_GST_BP,
      amount: rupeeText(l.amountMinor),
    })),
  };
}

export interface ImportBillRow {
  invoiceNumber: string;
  date: string;
  customer?: { phone: string; name?: string };
  lines: Array<{ description: string; hsnCode: string; qty: number; unitPriceMinor: number; rateBp: number; totalMinor?: number }>;
  totalMinor?: number;
}

type Result<T> = { value: T } | { error: string };

function oldLine(l: OldLine, n: number): Result<ImportBillRow["lines"][number]> {
  const qty = Number(l.qty);
  const rate = parseRupees(l.rate);
  const amount = l.amount.trim() ? parseRupees(l.amount) : null;
  if (!l.description.trim()) return { error: `Line ${n}: what was sold?` };
  if (!/^\d{4,8}$/.test(l.hsnCode.trim())) return { error: `Line ${n} (${l.description}): the HSN code is 4 to 8 digits` };
  if (!Number.isInteger(qty) || qty < 1) return { error: `Line ${n} (${l.description}): the quantity must be a whole number` };
  if (rate === null) return { error: `Line ${n} (${l.description}): the rate must be an amount in rupees` };
  return {
    value: {
      description: l.description.trim(),
      hsnCode: l.hsnCode.trim(),
      qty,
      unitPriceMinor: rate,
      rateBp: l.gstBp,
      ...(amount !== null ? { totalMinor: amount } : {}),
    },
  };
}

const customerOf = (draft: OldBillDraft, phone: string) =>
  phone ? { customer: { phone, ...(draft.customerName.trim() ? { name: draft.customerName.trim() } : {}) } } : {};

function totalOf(draft: OldBillDraft): { totalMinor?: number } {
  const total = draft.total.trim() ? parseRupees(draft.total) : null;
  return total === null ? {} : { totalMinor: total };
}

export function toImportBill(draft: OldBillDraft): Result<ImportBillRow> {
  if (!draft.invoiceNumber.trim()) return { error: "Enter the bill's number" };
  const phone = digitsOf(draft.customerPhone);
  if (draft.customerPhone.trim() && !/^[6-9]\d{9}$/.test(phone)) return { error: "Check the customer's mobile number (10 digits)" };
  if (draft.lines.length === 0) return { error: "There are no lines to bring in" };
  const lines: ImportBillRow["lines"] = [];
  for (const [i, l] of draft.lines.entries()) {
    const line = oldLine(l, i + 1);
    if ("error" in line) return line;
    lines.push(line.value);
  }
  return { value: { invoiceNumber: draft.invoiceNumber.trim(), date: draft.date, ...customerOf(draft, phone), lines, ...totalOf(draft) } };
}

export interface DueRow {
  key: string;
  name: string;
  phone: string;
  /** Rupees owed, as typed. */
  due: string;
}

/** A dues register: each line with a mobile number and an amount (the last on the line) → name, phone, amount owed. */
export function readDuesRegister(text: readonly string[]): DueRow[] {
  return text.flatMap((line, i) => {
    const phone = findMobile(line);
    if (!phone) return [];
    const withoutPhone = line.replace(MOBILE, " ");
    const amounts = [...withoutPhone.matchAll(AMOUNT)].map((m) => m[0]);
    const last = amounts.at(-1);
    if (!last) return [];
    // Drop a serial number ("1.", "2)") first, then the name is the text before the next number
    const body = withoutPhone.replace(/^\s*\d+[.)]?\s*/, "");
    const firstNumber = body.search(/\d/);
    const name = (firstNumber < 0 ? body : body.slice(0, firstNumber)).replace(/[\s|:,-]+$/g, "").trim();
    return [{ key: `due-${i}`, name, phone, due: rupeeText(toMinor(last)) }];
  });
}

export interface DueInput {
  phone: string;
  name: string;
  openingBalanceMinor: number;
}

export function toDueInputs(rows: readonly DueRow[]): Result<DueInput[]> {
  const out: DueInput[] = [];
  for (const [i, r] of rows.entries()) {
    const phone = digitsOf(r.phone);
    const due = parseRupees(r.due);
    if (!/^[6-9]\d{9}$/.test(phone)) return { error: `Row ${i + 1} (${r.name || r.phone}): check the mobile number` };
    if (due === null) return { error: `Row ${i + 1} (${r.name || r.phone}): the amount owed must be in rupees` };
    out.push({ phone, name: r.name.trim(), openingBalanceMinor: due });
  }
  return out.length > 0 ? { value: out } : { error: "There are no customers to save" };
}
