import { http, HttpResponse } from "msw";

/* The mock API's dues: one customer who has owed money for 45 days, one overdue supplier bill. */

const zone = (path: string) => [`*/api/:slug/admin${path}`, `*/api/admin${path}`];
const AGES = { "0-30": 0, "31-60": 100_000, "61-90": 0, "90+": 0 };

export const duesHandlers = [
  ...zone("/dues/summary").map((p) =>
    http.get(p, () =>
      HttpResponse.json({
        data: {
          receivable: { totalMinor: 100_000, customers: 1, buckets: AGES },
          payable: { totalMinor: 250_000, billsMinor: 105_000, suppliers: 1, buckets: { not_due: 0, "1-30": 105_000, "31-60": 0, "61-90": 0, "90+": 0 } },
          creditNotes: { totalMinor: 0, count: 0 },
        },
      }),
    ),
  ),
  ...zone("/dues/customers").map((p) =>
    http.get(p, () =>
      HttpResponse.json({
        data: [
          {
            customerId: "c-priya",
            name: "Priya Raman",
            phone: "9876543210",
            dueMinor: 100_000,
            creditLimitMinor: 0,
            oldestDate: "2026-11-03",
            oldestDays: 45,
            buckets: AGES,
          },
        ],
      }),
    ),
  ),
  ...zone("/dues/suppliers").map((p) =>
    http.get(p, () =>
      HttpResponse.json({
        data: [
          {
            purchaseId: "pur-old",
            number: "PUR/26-27/0001",
            supplierInvoiceNumber: "TK/88",
            supplierId: "sup-1",
            supplierName: "Tiruppur Knits",
            dueDate: "2026-12-06",
            outstandingMinor: 105_000,
            daysPastDue: 12,
            bucket: "1-30",
          },
        ],
      }),
    ),
  ),
  ...zone("/dues/credit-notes").map((p) => http.get(p, () => HttpResponse.json({ data: [] }))),
];
