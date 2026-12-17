import { describe, expect, test } from "bun:test";
import { parseHours } from "./WebsiteSettings";

describe("opening hours text", () => {
  test("one line per entry: days, then hours (colon or bar)", () => {
    expect(parseHours("Mon–Sat: 10:00 – 21:00\n\nSunday | Closed\n")).toEqual([
      { days: "Mon–Sat", hours: "10:00 – 21:00" },
      { days: "Sunday", hours: "Closed" },
    ]);
  });

  test("a line without hours says Open", () => {
    expect(parseHours("Festival days")).toEqual([{ days: "Festival days", hours: "Open" }]);
  });
});
