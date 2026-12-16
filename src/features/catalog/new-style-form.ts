import type { NewStyle } from "@/api/admin/retail-admin.api";
import { parseRupees } from "@/lib/retail";

/* The new-style form's values and the checks before it is sent (the API checks again). */

export interface StyleForm {
  code: string;
  name: string;
  hsnCode: string;
  mrp: string;
  price: string;
  cost: string;
  attributes: Record<string, string>;
  grid: Record<string, string[]>;
}

export const EMPTY_STYLE: StyleForm = { code: "", name: "", hsnCode: "6211", mrp: "", price: "", cost: "", attributes: {}, grid: {} };

const HSN = /^\d{4,8}$/;

interface Amounts {
  mrpMinor: number | null;
  priceMinor: number | null;
  costMinor: number | null | undefined;
}

const isAbove = (a: number | null, b: number | null) => a !== null && b !== null && a > b;

/** Each check: is it a problem, and what to tell the person. */
function findProblems(form: StyleForm, m: Amounts): string[] {
  const checks: Array<[boolean, string]> = [
    [!form.code.trim(), "Style code is needed"],
    [!form.name.trim(), "Name is needed"],
    [!HSN.test(form.hsnCode), "HSN code is 4–8 digits"],
    [m.mrpMinor === null, "MRP must be an amount like 1499 or 1499.50"],
    [m.priceMinor === null, "Selling price must be an amount"],
    [isAbove(m.priceMinor, m.mrpMinor), "Selling price can't be above MRP"],
    [m.costMinor === null, "Cost price must be an amount"],
  ];
  return checks.filter(([isProblem]) => isProblem).map(([, message]) => message);
}

export function toNewStyle(form: StyleForm): { style?: NewStyle; problems: string[] } {
  const mrpMinor = parseRupees(form.mrp);
  const priceMinor = parseRupees(form.price);
  const costMinor = form.cost.trim() ? parseRupees(form.cost) : undefined;
  const problems = findProblems(form, { mrpMinor, priceMinor, costMinor });
  if (problems.length > 0 || mrpMinor === null || priceMinor === null || costMinor === null) return { problems };
  const attributes = Object.fromEntries(Object.entries(form.attributes).filter(([, v]) => v.trim()));
  const grid = Object.fromEntries(Object.entries(form.grid).filter(([, v]) => v.length > 0));
  return {
    problems: [],
    style: {
      code: form.code.trim(),
      name: form.name.trim(),
      hsnCode: form.hsnCode,
      attributes,
      grid,
      mrpMinor,
      priceMinor,
      ...(costMinor === undefined ? {} : { costMinor }),
    },
  };
}
