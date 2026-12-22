import { http, HttpResponse } from "msw";
import type { Offer, OfferInput } from "@/api/admin/offers.api";

/*
  The mock API's offers: one automatic offer and the WELCOME10 coupon the mock counter accepts. Created,
  changed and stopped in memory. (The real offer rules are tested in the API repo.)
*/

const zone = (path: string) => [`*/api/:slug/admin${path}`, `*/api/admin${path}`];
const notFound = () => HttpResponse.json({ error: { code: "not_found", message: "Offer not found", requestId: "mock-req" } }, { status: 404 });

const offers = new Map<string, Offer>([
  [
    "offer-kurtas",
    {
      id: "offer-kurtas",
      name: "20% off kurtas",
      rule: { kind: "item_discount", discount: { kind: "percent", value: 2000 } },
      target: { attribute: { key: "category", value: "Kurta" } },
      couponCode: null,
      maxUses: null,
      uses: 0,
      startsOn: "2026-12-01",
      endsOn: null,
      isArchived: true,
      createdAt: "2026-12-01T09:00:00.000Z",
    },
  ],
  [
    "offer-welcome",
    {
      id: "offer-welcome",
      name: "Welcome 10%",
      rule: { kind: "bill_discount", minSpendMinor: 0, discount: { kind: "percent", value: 1000 }, maxDiscountMinor: null },
      target: null,
      couponCode: "WELCOME10",
      maxUses: 100,
      uses: 3,
      startsOn: "2026-12-01",
      endsOn: null,
      isArchived: false,
      createdAt: "2026-12-02T09:00:00.000Z",
    },
  ],
]);

const FRESH = { uses: 0, isArchived: false, createdAt: "" };

const fromInput = (id: string, input: OfferInput, previous: Pick<Offer, "uses" | "isArchived" | "createdAt"> = FRESH): Offer => ({
  id,
  name: input.name,
  rule: input.rule,
  target: input.target ?? null,
  couponCode: input.couponCode?.toUpperCase() ?? null,
  maxUses: input.maxUses ?? null,
  startsOn: input.startsOn,
  endsOn: input.endsOn ?? null,
  uses: previous.uses,
  isArchived: previous.isArchived,
  createdAt: previous.createdAt,
});

function setArchived(id: string, isArchived: boolean) {
  const offer = offers.get(id);
  if (!offer) return notFound();
  const next = { ...offer, isArchived };
  offers.set(id, next);
  return HttpResponse.json({ data: next });
}

export const offersHandlers = [
  ...zone("/offers").map((p) =>
    http.get(p, ({ request }) => {
      const isIncludingArchived = new URL(request.url).searchParams.get("includeArchived") === "true";
      return HttpResponse.json({ data: [...offers.values()].filter((o) => isIncludingArchived || !o.isArchived) });
    }),
  ),
  ...zone("/offers").map((p) =>
    http.post(p, async ({ request }) => {
      const offer = fromInput(`offer-${offers.size + 1}`, (await request.json()) as OfferInput);
      offers.set(offer.id, offer);
      return HttpResponse.json({ data: offer }, { status: 201 });
    }),
  ),
  ...zone("/offers/:id").map((p) =>
    http.patch(p, async ({ params, request }) => {
      const previous = offers.get(String(params.id));
      if (!previous) return notFound();
      const offer = fromInput(previous.id, (await request.json()) as OfferInput, previous);
      offers.set(offer.id, offer);
      return HttpResponse.json({ data: offer });
    }),
  ),
  ...zone("/offers/:id/archive").map((p) => http.post(p, ({ params }) => setArchived(String(params.id), true))),
  ...zone("/offers/:id/restore").map((p) => http.post(p, ({ params }) => setArchived(String(params.id), false))),
];
