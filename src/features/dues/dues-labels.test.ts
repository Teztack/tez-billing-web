import { describe, expect, test } from "bun:test";
import { dueText, owedText } from "./dues-labels";

describe("due and owed words", () => {
  test("before, on and after the due date", () => {
    expect([-5, -1, 0, 1, 12].map(dueText)).toEqual(["Due in 5 days", "Due in 1 day", "Due today", "1 day overdue", "12 days overdue"]);
  });

  test("how long a customer has owed", () => {
    expect([0, 1, 45].map(owedText)).toEqual(["Owed since today", "Owed for 1 day", "Owed for 45 days"]);
  });
});
