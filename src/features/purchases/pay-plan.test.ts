import { describe, expect, test } from "bun:test";
import { settlePlan, tickedTotal } from "./pay-plan";

const bills = [
  { id: "b2", dueDate: "2026-12-20", outstandingMinor: 60_000 },
  { id: "b1", dueDate: "2026-11-10", outstandingMinor: 40_000 },
  { id: "b3", dueDate: "2027-01-05", outstandingMinor: 25_000 },
];

describe("settling a supplier payment", () => {
  test("oldest first is left to the server; on account sends an empty list", () => {
    expect(settlePlan(10_000, "oldest", bills, new Set())).toBeUndefined();
    expect(settlePlan(10_000, "account", bills, new Set(["b1"]))).toEqual([]);
  });

  test("ticked bills take what is left on them, earliest due first, until the money runs out", () => {
    expect(settlePlan(70_000, "chosen", bills, new Set(["b2", "b1"]))).toEqual([
      { purchaseId: "b1", amountMinor: 40_000 },
      { purchaseId: "b2", amountMinor: 30_000 },
    ]);
  });

  test("the ticked bills' total fills the amount", () => {
    expect(tickedTotal(bills, new Set(["b1", "b3"]))).toBe(65_000);
  });
});
