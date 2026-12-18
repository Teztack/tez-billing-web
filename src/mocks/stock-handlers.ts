import { http, HttpResponse } from "msw";
import type { StockRow } from "@/api/admin/stock.api";
import { ITEMS } from "./data";

/*
  The mock API's stock: the two kurta sizes with on-hand counts, a summary, adjustments and counts that move
  them, and an item's history. Cost is fixed at Rs 650 a piece.
*/

const zone = (path: string) => [`*/api/:slug/admin${path}`, `*/api/admin${path}`];
const notFound = (what: string) => HttpResponse.json({ error: { code: "not_found", message: `${what} not found`, requestId: "mock-req" } }, { status: 404 });
const COST = 65_000;
const REORDER = 5;
/** Size M is well stocked; size L is running low. */
const M_ON_HAND = 12;
const L_ON_HAND = 3;

const onHand = new Map<string, number>([
  ["v-krt-m", M_ON_HAND],
  ["v-krt-l", L_ON_HAND],
]);
const history = new Map<string, Array<{ id: string; at: string; kind: string; qtyDelta: number; note: string }>>();

function rowFor(variantId: string): StockRow | undefined {
  const item = ITEMS.find((i) => i.id === variantId);
  if (!item) return undefined;
  const qty = onHand.get(variantId) ?? 0;
  return {
    variantId,
    styleId: item.styleId,
    styleCode: item.styleCode,
    styleName: item.styleName,
    category: "Kurta",
    axes: item.axes,
    sku: item.sku,
    barcode: item.barcode,
    onHand: qty,
    reorderLevel: REORDER,
    costMinor: COST,
    priceMinor: item.priceMinor,
    mrpMinor: item.mrpMinor,
    valueMinor: Math.max(0, qty) * COST,
    isLow: qty <= REORDER,
    isOut: qty <= 0,
  };
}

const rows = () => ITEMS.map((i) => rowFor(i.id)).filter((r): r is StockRow => r !== undefined);

function move(variantId: string, qtyDelta: number, kind: string, note: string) {
  onHand.set(variantId, (onHand.get(variantId) ?? 0) + qtyDelta);
  history.set(variantId, [{ id: `m-${Date.now()}-${variantId}`, at: new Date().toISOString(), kind, qtyDelta, note }, ...(history.get(variantId) ?? [])]);
}

export const stockHandlers = [
  ...zone("/stock").map((p) =>
    http.get(p, ({ request }) => {
      const show = new URL(request.url).searchParams.get("show");
      const data = rows().filter((r) => (show === "low" ? r.isLow : show === "out" ? r.isOut : true));
      return HttpResponse.json({ data, page: { page: 1, pageSize: 50, totalCount: data.length, totalPages: 1 } });
    }),
  ),
  ...zone("/stock/summary").map((p) =>
    http.get(p, () => {
      const all = rows();
      return HttpResponse.json({
        data: {
          items: all.length,
          pieces: all.reduce((a, r) => a + Math.max(0, r.onHand), 0),
          valueAtCostMinor: all.reduce((a, r) => a + r.valueMinor, 0),
          valueAtPriceMinor: all.reduce((a, r) => a + Math.max(0, r.onHand) * r.priceMinor, 0),
          lowCount: all.filter((r) => r.isLow).length,
          outCount: all.filter((r) => r.isOut).length,
        },
      });
    }),
  ),
  ...zone("/stock/items/:id").map((p) =>
    http.get(p, ({ params }) => {
      const item = rowFor(String(params.id));
      if (!item) return notFound("Item");
      const entries = (history.get(item.variantId) ?? []).map((h) => ({
        ...h,
        unitCostMinor: COST,
        refType: "adjustment",
        refId: null,
        refLabel: "",
        balanceAfter: item.onHand,
      }));
      return HttpResponse.json({ data: { item, entries } });
    }),
  ),
  ...zone("/stock/adjustments").map((p) =>
    http.post(p, async ({ request }) => {
      const body = (await request.json()) as { reason: string; note?: string; lines: Array<{ variantId: string; qtyDelta: number }> };
      for (const l of body.lines) move(l.variantId, l.qtyDelta, "adjustment", body.reason);
      const lines = body.lines.map((l) => ({ ...l, sku: rowFor(l.variantId)?.sku ?? "", description: "", unitCostMinor: COST }));
      return HttpResponse.json(
        { data: { id: `adj-${Date.now()}`, kind: "adjustment", reason: body.reason, note: body.note ?? "", createdAt: new Date().toISOString(), lines } },
        { status: 201 },
      );
    }),
  ),
  ...zone("/stock/counts").map((p) =>
    http.post(p, async ({ request }) => {
      const body = (await request.json()) as { lines: Array<{ variantId: string; countedQty: number }> };
      const lines = body.lines.map((l) => {
        const before = onHand.get(l.variantId) ?? 0;
        if (l.countedQty !== before) move(l.variantId, l.countedQty - before, "adjustment", "count");
        return { variantId: l.variantId, before, counted: l.countedQty, delta: l.countedQty - before };
      });
      return HttpResponse.json({ data: { adjustmentId: lines.some((l) => l.delta !== 0) ? `adj-${Date.now()}` : null, lines } });
    }),
  ),
  ...zone("/stock/reorder-levels").map((p) => http.patch(p, () => new HttpResponse(null, { status: 204 }))),
];
