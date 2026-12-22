import { http, HttpResponse } from "msw";
import type { Expense, ExpenseInput } from "@/api/account/expenses.api";
import type { DayClose } from "@/api/admin/cashbook.api";

/*
  The mock API's expenses and day close. The day's cash: Rs 2,000 opening, Rs 5,198 cash sales, less the cash
  expenses recorded. Closing keeps the counted cash and works out the difference.
*/

const route = (z: string, path: string) => [`*/api/:slug/${z}${path}`, `*/api/${z}${path}`];
const today = () => new Date().toISOString().slice(0, 10);
const OPENING = 200_000;
const CASH_SALES = 519_800;

const expenses: Expense[] = [];
const closes = new Map<string, DayClose>();

const cashExpenses = (date: string) => expenses.filter((e) => e.spentOn === date && e.mode === "cash" && !e.isVoided).reduce((a, e) => a + e.amountMinor, 0);
const expectedFor = (date: string) => OPENING + CASH_SALES - cashExpenses(date);

export const cashbookHandlers = [
  ...route("account", "/expenses").map((p) =>
    http.get(p, () => {
      const counted = expenses.filter((e) => !e.isVoided);
      return HttpResponse.json({
        data: expenses,
        totalMinor: counted.reduce((a, e) => a + e.amountMinor, 0),
        page: { page: 1, pageSize: 50, totalCount: expenses.length, totalPages: 1 },
      });
    }),
  ),
  ...route("account", "/expenses").map((p) =>
    http.post(p, async ({ request }) => {
      const body = (await request.json()) as ExpenseInput;
      const expense: Expense = {
        id: `exp-${expenses.length + 1}`,
        spentOn: body.spentOn ?? today(),
        category: body.category,
        description: body.description ?? "",
        amountMinor: body.amountMinor,
        mode: body.mode,
        reference: body.reference ?? "",
        createdAt: new Date().toISOString(),
        isVoided: false,
        voidReason: null,
      };
      expenses.unshift(expense);
      return HttpResponse.json({ data: expense }, { status: 201 });
    }),
  ),
  ...route("admin", "/cashbook/day").map((p) =>
    http.get(p, ({ request }) => {
      const date = new URL(request.url).searchParams.get("date") ?? today();
      return HttpResponse.json({
        data: {
          date,
          openingCashMinor: OPENING,
          cashSalesMinor: CASH_SALES,
          cashCollectedMinor: 0,
          cashRefundsMinor: 0,
          cashExpensesMinor: cashExpenses(date),
          cashToSuppliersMinor: 0,
          expectedCashMinor: expectedFor(date),
          salesByMode: [
            { mode: "cash", amountMinor: CASH_SALES },
            { mode: "upi", amountMinor: 259_800 },
          ],
          close: closes.get(date) ?? null,
          // A phone billing offline synced one Rs 1,299 cash bill after the day was closed
          lateBills: closes.has(date) ? { count: 1, totalMinor: 129_900, cashMinor: 129_900 } : null,
        },
      });
    }),
  ),
  ...route("admin", "/cashbook/close").map((p) =>
    http.post(p, async ({ request }) => {
      const body = (await request.json()) as { date: string; countedCashMinor: number; depositedMinor?: number; note?: string };
      const expected = expectedFor(body.date);
      const deposited = body.depositedMinor ?? 0;
      const close: DayClose = {
        id: `close-${body.date}`,
        date: body.date,
        openingCashMinor: OPENING,
        cashSalesMinor: CASH_SALES,
        cashCollectedMinor: 0,
        cashRefundsMinor: 0,
        cashExpensesMinor: cashExpenses(body.date),
        cashToSuppliersMinor: 0,
        expectedCashMinor: expected,
        countedCashMinor: body.countedCashMinor,
        differenceMinor: body.countedCashMinor - expected,
        depositedMinor: deposited,
        closingCashMinor: body.countedCashMinor - deposited,
        note: body.note ?? "",
        createdAt: new Date().toISOString(),
      };
      closes.set(body.date, close);
      return HttpResponse.json({ data: close }, { status: 201 });
    }),
  ),
  ...route("admin", "/cashbook/closes").map((p) =>
    http.get(p, () => HttpResponse.json({ data: [...closes.values()], page: { page: 1, pageSize: 30, totalCount: closes.size, totalPages: 1 } })),
  ),
];
