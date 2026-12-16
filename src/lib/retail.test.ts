import { describe, expect, test } from "bun:test";
import { axesText, canManage, formatInr, formatPercent, parsePercent, parseRupees } from "./retail";

describe("rupees", () => {
  test("format paise with Indian grouping", () => {
    expect(formatInr(129_900)).toBe("₹1,299.00");
    expect(formatInr(12_990_000)).toBe("₹1,29,900.00");
  });

  test("parse what people type into paise, exactly", () => {
    expect(parseRupees("1,299")).toBe(129_900);
    expect(parseRupees("₹ 1299.5")).toBe(129_950);
    expect(parseRupees("0.05")).toBe(5);
    expect(parseRupees("12.345")).toBeNull();
    expect(parseRupees("abc")).toBeNull();
    expect(parseRupees("")).toBeNull();
  });
});

describe("percent", () => {
  test("basis points both ways", () => {
    expect(parsePercent("12.5")).toBe(1250);
    expect(parsePercent("10%")).toBe(1000);
    expect(parsePercent("101")).toBeNull();
    expect(formatPercent(1250)).toBe("12.5%");
  });
});

describe("roles and labels", () => {
  test("only owners and managers manage", () => {
    expect(canManage("owner")).toBe(true);
    expect(canManage("admin")).toBe(true);
    expect(canManage("member")).toBe(false);
    expect(canManage(undefined)).toBe(false);
  });

  test("variant axes read naturally", () => {
    expect(axesText({ size: "M", color: "Navy" })).toBe("M / Navy");
  });
});
