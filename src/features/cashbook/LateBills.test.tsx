import { describe, expect, test } from "bun:test";
import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { CashDay, DayClose } from "@/api/admin/cashbook.api";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";
import { DayCloseScreen } from "./DayCloseScreen";

const CLOSE = {
  id: "close-1",
  date: "2026-12-21",
  openingCashMinor: 200_000,
  expectedCashMinor: 500_000,
  countedCashMinor: 500_000,
  differenceMinor: 0,
  depositedMinor: 0,
  closingCashMinor: 500_000,
  note: "",
  createdAt: "2026-12-21T15:00:00.000Z",
} as unknown as DayClose;

const day = (lateBills: CashDay["lateBills"]) =>
  ({
    date: "2026-12-21",
    openingCashMinor: 200_000,
    cashSalesMinor: 300_000,
    cashCollectedMinor: 0,
    cashRefundsMinor: 0,
    cashExpensesMinor: 0,
    cashToSuppliersMinor: 0,
    expectedCashMinor: 605_000,
    salesByMode: [{ mode: "cash", amountMinor: 300_000 }],
    close: CLOSE,
    lateBills,
  }) satisfies CashDay;

const serve = (body: CashDay) =>
  server.use(
    http.get("*/api/:slug/admin/cashbook/day", () => HttpResponse.json({ data: body })),
    http.get("*/api/:slug/admin/cashbook/closes", () => HttpResponse.json({ data: [CLOSE], page: { page: 1, pageSize: 30, totalCount: 1, totalPages: 1 } })),
  );

describe("bills that arrive after a day was closed", () => {
  test("the closed day says how many and how much cash, and that the close stands", async () => {
    serve(day({ count: 1, totalMinor: 105_000, cashMinor: 105_000 }));
    renderWithQuery(<DayCloseScreen slug="acme" />);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("1 bill (₹1,050.00, ₹1,050.00 in cash) reached the store after this"));
    expect(screen.getByRole("status").textContent).toContain("The close stays as counted.");
  });

  test("no late bills, no notice", async () => {
    serve(day({ count: 0, totalMinor: 0, cashMinor: 0 }));
    renderWithQuery(<DayCloseScreen slug="acme" />);
    await waitFor(() => expect(screen.getByText("Day closed")).toBeTruthy());
    expect(screen.queryByRole("status")).toBeNull();
  });
});
