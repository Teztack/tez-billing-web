import { http, HttpResponse } from "msw";

/*
  The mock API's accountant reports (profit and loss, GSTR-3B, GSTR-1, purchase register) with fixed figures
  that add up, and the catalog import: rows with a code, name, HSN and prices are accepted, others reported.
*/

const zone = (path: string) => [`*/api/:slug/admin${path}`, `*/api/admin${path}`];
const json = (data: unknown) => () => HttpResponse.json({ data });

const B2B_ROW = {
  invoiceNumber: "ACM/26-27/000120",
  date: "2026-12-10",
  customerName: "Meena Textiles",
  customerGstin: "33AABCM1234D1Z2",
  placeOfSupply: "33",
  invoiceValueMinor: 259_800,
  rateBp: 500,
  taxableMinor: 247_428,
  igstMinor: 0,
  cgstMinor: 6_186,
  sgstMinor: 6_186,
};

const reportHandlers = [
  ...zone("/reports/profit").map((p) =>
    http.get(
      p,
      json({
        salesMinor: 5_304_762,
        returnsMinor: 123_714,
        netSalesMinor: 5_181_048,
        costOfSalesMinor: 2_900_000,
        grossProfitMinor: 2_281_048,
        expensesMinor: 1_500_000,
        expensesByCategory: [
          { category: "rent", amountMinor: 1_200_000 },
          { category: "tea_snacks", amountMinor: 300_000 },
        ],
        stockLossMinor: 65_000,
        netProfitMinor: 716_048,
      }),
    ),
  ),
  ...zone("/reports/gstr3b").map((p) =>
    http.get(
      p,
      json({
        outward: { taxableMinor: 5_181_048, igstMinor: 0, cgstMinor: 129_526, sgstMinor: 129_526 },
        inputCredit: { taxableMinor: 2_000_000, igstMinor: 0, cgstMinor: 50_000, sgstMinor: 50_000 },
        unregisteredPurchasesMinor: 40_000,
        net: { igstMinor: 0, cgstMinor: 79_526, sgstMinor: 79_526 },
      }),
    ),
  ),
  ...zone("/reports/gstr1").map((p) => http.get(p, json({ b2b: [B2B_ROW], b2cl: [], b2cs: [], creditNotes: [], hsn: [] }))),
  ...zone("/reports/purchases").map((p) => http.get(p, json([]))),
];

interface Row {
  code?: string;
  name?: string;
  hsnCode?: string;
  openingQty?: number;
}

const importHandlers = zone("/catalog/import").map((p) =>
  http.post(p, async ({ request }) => {
    const { rows } = (await request.json()) as { rows: Row[]; isDryRun?: boolean };
    const problems = rows.flatMap((r, i) =>
      r.code && r.name && /^\d{4,8}$/.test(r.hsnCode ?? "") ? [] : [{ row: i + 1, code: r.code ?? "", message: "Code, name and a 4–8 digit HSN are needed" }],
    );
    const good = rows.filter((_r, i) => !problems.some((pr) => pr.row === i + 1));
    return HttpResponse.json({
      data: {
        stylesCreated: new Set(good.map((r) => r.code)).size,
        variantsCreated: good.length,
        piecesStocked: good.reduce((a, r) => a + (r.openingQty ?? 0), 0),
        problems,
      },
    });
  }),
);

export const filingHandlers = [...reportHandlers, ...importHandlers];
