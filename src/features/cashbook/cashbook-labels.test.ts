import { describe, expect, test } from "bun:test";
import { categoryLabel, dateText, modeLabel, periodRange } from "./cashbook-labels";

describe("periods", () => {
  const now = new Date(2026, 11, 18);

  test("this month runs from the 1st to today", () => {
    expect(periodRange("month", now)).toEqual({ from: "2026-12-01", to: "2026-12-18" });
  });

  test("last month is the whole previous month, across a year boundary too", () => {
    expect(periodRange("last-month", now)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(periodRange("last-month", new Date(2027, 0, 5))).toEqual({ from: "2026-12-01", to: "2026-12-31" });
  });

  test("all has no limits", () => {
    expect(periodRange("all", now)).toEqual({});
  });
});

describe("labels", () => {
  test("known words, and the store's own categories made readable", () => {
    expect(categoryLabel("tea_snacks")).toBe("Tea & snacks");
    expect(categoryLabel("staff_lunch")).toBe("staff lunch");
    expect(modeLabel("credit")).toBe("On credit");
    expect(dateText("2026-12-18")).toBe("18 Dec 2026");
  });
});
