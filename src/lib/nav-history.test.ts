import { beforeEach, describe, expect, test } from "bun:test";
import { previousOf, readHistory, recordVisit } from "./nav-history";

describe("where Back goes", () => {
  beforeEach(() => window.sessionStorage.clear());

  test("the page visited before, with its filters; a filter change doesn't stack", () => {
    recordVisit("/customers");
    recordVisit("/customers?show=due&page=2");
    recordVisit("/customers/c-1");
    expect(readHistory()).toEqual(["/customers?show=due&page=2", "/customers/c-1"]);
    expect(previousOf(readHistory(), "/customers/c-1")).toBe("/customers?show=due&page=2");
  });

  test("nothing before: no previous page", () => {
    recordVisit("/bills/b-1");
    expect(previousOf(readHistory(), "/bills/b-1")).toBeNull();
  });
});
