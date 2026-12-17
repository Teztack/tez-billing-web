import { describe, expect, test } from "bun:test";
import { rangeFor, rangeLabel, todayIn } from "./report-dates";

describe("report periods", () => {
  test("presets from a store's today", () => {
    expect(rangeFor("today", "2026-12-17")).toEqual({ from: "2026-12-17", to: "2026-12-17" });
    expect(rangeFor("last7", "2026-12-17")).toEqual({ from: "2026-12-11", to: "2026-12-17" });
    expect(rangeFor("thisMonth", "2026-12-17")).toEqual({ from: "2026-12-01", to: "2026-12-17" });
    expect(rangeFor("lastMonth", "2026-03-10")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(rangeFor("lastMonth", "2026-01-05")).toEqual({ from: "2025-12-01", to: "2025-12-31" });
  });

  test("the financial year starts on 1 April", () => {
    expect(rangeFor("thisFy", "2026-12-17")).toEqual({ from: "2026-04-01", to: "2026-12-17" });
    expect(rangeFor("thisFy", "2027-02-10")).toEqual({ from: "2026-04-01", to: "2027-02-10" });
  });

  test("today is the store's today: 23:30 UTC is already tomorrow in India", () => {
    expect(todayIn("Asia/Kolkata", new Date("2026-12-17T23:30:00Z"))).toBe("2026-12-18");
    expect(todayIn("UTC", new Date("2026-12-17T23:30:00Z"))).toBe("2026-12-17");
  });

  test("labels", () => {
    expect(rangeLabel({ from: "2026-12-17", to: "2026-12-17" })).toBe("17 Dec 2026");
    expect(rangeLabel({ from: "2026-12-01", to: "2026-12-17" })).toBe("1 Dec – 17 Dec 2026");
  });
});
