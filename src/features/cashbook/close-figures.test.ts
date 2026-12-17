import { describe, expect, test } from "bun:test";
import { closeFigures, differenceText } from "./CloseDayForm";

const typed = (patch: Partial<{ opening: string; counted: string; deposited: string }>) => ({ opening: "", counted: "", deposited: "", ...patch });

describe("closing figures", () => {
  test("after the first close the opening cash comes from the books", () => {
    const f = closeFigures({ openingCashMinor: 25_500, expectedCashMinor: 91_500 }, typed({ counted: "915", opening: "999" }));
    expect(f).toEqual(expect.objectContaining({ isFirst: false, expected: 91_500, counted: 91_500, isReady: true }));
  });

  test("the first close adds the morning's cash to what is expected", () => {
    const f = closeFigures({ openingCashMinor: null, expectedCashMinor: 66_000 }, typed({ opening: "100", counted: "755" }));
    expect(f.expected).toBe(76_000);
    expect(differenceText((f.counted ?? 0) - f.expected)).toBe("Short by ₹5.00");
  });

  test("not ready without a count, or with more taken to the bank than counted", () => {
    const day = { openingCashMinor: 0, expectedCashMinor: 1_000 };
    expect(closeFigures(day, typed({})).isReady).toBe(false);
    const f = closeFigures(day, typed({ counted: "10", deposited: "11" }));
    expect(f).toEqual(expect.objectContaining({ isTooMuchDeposited: true, isReady: false }));
  });

  test("differences read in words", () => {
    expect(differenceText(2_000)).toBe("Over by ₹20.00");
    expect(differenceText(0)).toBe("Matches the books");
  });
});
