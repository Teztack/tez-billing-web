import { describe, expect, test } from "bun:test";
import { csvRupees, toCsv } from "./csv";
import { formatInrCompact } from "./retail";

describe("csv", () => {
  test("quotes what needs quoting and neutralises formulas", () => {
    expect(
      toCsv(
        ["HSN", "Note"],
        [
          ["6211", 'Say "hi", ok'],
          ["6203", "=SUM(A1)"],
        ],
      ),
    ).toBe('HSN,Note\r\n6211,"Say ""hi"", ok"\r\n6203,\'=SUM(A1)');
  });

  test("rupees with two decimals", () => {
    expect(csvRupees(129_950)).toBe("1299.50");
    expect(csvRupees(-500)).toBe("-5.00");
  });
});

describe("compact rupees for chart axes", () => {
  test("Indian units", () => {
    expect(formatInrCompact(95_000)).toBe("₹950");
    expect(formatInrCompact(1_250_000)).toBe("₹12.5K");
    expect(formatInrCompact(12_000_000)).toBe("₹1.2L");
    expect(formatInrCompact(3_400_000_000)).toBe("₹3.4Cr");
  });
});
