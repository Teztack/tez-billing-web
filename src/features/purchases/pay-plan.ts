/*
  How a payment to a supplier is settled: the oldest due bills first (the server decides), only the bills
  ticked (each takes what is left on it until the money runs out), or none — all on account.
*/

export type SettleChoice = "oldest" | "chosen" | "account";

export interface OpenBill {
  id: string;
  dueDate: string;
  outstandingMinor: number;
}

/** The `settle` list to send: undefined = oldest first, [] = on account, or the ticked bills by due date. */
export function settlePlan(amountMinor: number, choice: SettleChoice, bills: readonly OpenBill[], ticked: ReadonlySet<string>) {
  if (choice === "oldest") return undefined;
  if (choice === "account") return [];
  let left = amountMinor;
  const plan: Array<{ purchaseId: string; amountMinor: number }> = [];
  for (const bill of [...bills].filter((b) => ticked.has(b.id)).sort((a, b) => a.dueDate.localeCompare(b.dueDate))) {
    if (left <= 0) break;
    const take = Math.min(left, bill.outstandingMinor);
    plan.push({ purchaseId: bill.id, amountMinor: take });
    left -= take;
  }
  return plan;
}

/** What the ticked bills still need: the amount to fill in when nothing is typed yet. */
export const tickedTotal = (bills: readonly OpenBill[], ticked: ReadonlySet<string>): number =>
  bills.filter((b) => ticked.has(b.id)).reduce((a, b) => a + b.outstandingMinor, 0);
