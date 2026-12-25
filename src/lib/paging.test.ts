import { describe, expect, test } from "bun:test";
import { pageOfRows } from "./paging";

describe("paging a whole list", () => {
  test("one page of rows and the info for the control", () => {
    const rows = Array.from({ length: 45 }, (_, i) => i + 1);
    expect(pageOfRows(rows, 2).rows[0]).toBe(21);
    expect(pageOfRows(rows, 3).info).toEqual({ page: 3, pageSize: 20, totalCount: 45, totalPages: 3 });
    expect(pageOfRows(rows, 9).info.page).toBe(3);
    expect(pageOfRows([], 1).info).toEqual({ page: 1, pageSize: 20, totalCount: 0, totalPages: 1 });
  });
});
