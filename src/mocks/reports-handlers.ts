import { http, HttpResponse } from "msw";

/* The mock API's reports: one fixed week of figures, whatever the period. */

const zone = (path: string) => [`*/api/:slug/admin/reports${path}`, `*/api/admin/reports${path}`];

const DAYS = [
  { date: "2026-12-11", bills: 8, totalMinor: 1_250_000, returnsMinor: 0 },
  { date: "2026-12-12", bills: 12, totalMinor: 1_980_000, returnsMinor: 129_900 },
  { date: "2026-12-13", bills: 15, totalMinor: 2_340_000, returnsMinor: 0 },
];

const json = (data: unknown) => () => HttpResponse.json({ data });

export const reportsHandlers = [
  ...zone("/summary").map((p) =>
    http.get(
      p,
      json({
        bills: 35,
        piecesSold: 61,
        grossMinor: 5_900_000,
        discountMinor: 330_000,
        taxableMinor: 5_304_762,
        taxMinor: 265_238,
        totalMinor: 5_570_000,
        creditGivenMinor: 0,
        averageBillMinor: 159_143,
        returns: 1,
        returnsMinor: 129_900,
        netSalesMinor: 5_440_100,
        costMinor: 2_900_000,
        marginMinor: 2_404_762,
      }),
    ),
  ),
  ...zone("/sales-by-day").map((p) => http.get(p, json(DAYS))),
  ...zone("/payments").map((p) =>
    http.get(
      p,
      json([
        { mode: "upi", payments: 20, amountMinor: 3_200_000 },
        { mode: "cash", payments: 13, amountMinor: 2_100_000 },
        { mode: "card", payments: 2, amountMinor: 270_000 },
      ]),
    ),
  ),
  ...zone("/gst").map((p) =>
    http.get(
      p,
      json([
        {
          hsnCode: "6211",
          rateBp: 500,
          qty: 60,
          taxableMinor: 5_304_762,
          cgstMinor: 132_619,
          sgstMinor: 132_619,
          igstMinor: 0,
          totalMinor: 5_570_000,
          returnedTaxableMinor: 123_714,
        },
      ]),
    ),
  ),
  ...zone("/top-items").map((p) =>
    http.get(
      p,
      json([
        { label: "KRT-101 · Cotton Kurta", qty: 40, totalMinor: 3_900_000, marginMinor: 1_700_000 },
        { label: "SRT-12 · Linen Shirt", qty: 21, totalMinor: 1_670_000, marginMinor: 704_762 },
      ]),
    ),
  ),
  ...zone("/discounts").map((p) =>
    http.get(p, json([{ userId: "u-owner", name: "Ada Owner", bills: 35, discountedBills: 6, discountMinor: 330_000, approvals: 1 }])),
  ),
  ...zone("/returns").map((p) => http.get(p, json([{ reason: "size_issue", returns: 1, totalMinor: 129_900 }]))),
];
