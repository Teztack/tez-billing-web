import { http, HttpResponse } from "msw";
import type { CatalogCard, CatalogItem, WebsiteContent } from "@/api/public/website.api";
import { ITEMS, STORE_SETTINGS } from "./data";

/* The mock API's store website: Acme's site is published with one kurta in sizes M (in stock) and L (sold out). */

const zone = (z: string, path: string) => [`*/api/:slug/${z}${path}`, `*/api/${z}${path}`];
const notFound = (what: string) => HttpResponse.json({ error: { code: "not_found", message: `${what} not found`, requestId: "mock-req" } }, { status: 404 });

let content: WebsiteContent = {
  isPublished: true,
  tagline: "Kurtas, sarees and festive wear",
  about: "A family store on Anna Salai since 1998.",
  whatsapp: "919876543210",
  hours: [
    { days: "Mon–Sat", hours: "10:00 – 21:00" },
    { days: "Sunday", hours: "Closed" },
  ],
  links: { instagram: "https://instagram.com/acme" },
};

const KURTA: CatalogCard = {
  code: "KRT-101",
  name: "Cotton Kurta",
  category: "Kurta",
  brand: "Tez",
  minPriceMinor: 129_900,
  maxPriceMinor: 129_900,
  mrpMinor: 149_900,
  sizesInStock: ["M"],
  colorsInStock: ["Navy"],
  isInStock: true,
};

const ITEM: CatalogItem = {
  ...KURTA,
  attributes: { category: "Kurta", brand: "Tez" },
  variants: ITEMS.map((i) => ({ axes: i.axes, priceMinor: i.priceMinor, mrpMinor: i.mrpMinor, isInStock: i.axes.size === "M" })),
};

export const websiteHandlers = [
  ...zone("public", "/website").map((p) =>
    http.get(p, () =>
      HttpResponse.json({
        data: content.isPublished
          ? { ...content, isPublished: true, name: STORE_SETTINGS.legalName, address: STORE_SETTINGS.address, phone: STORE_SETTINGS.phone }
          : { isPublished: false, name: "Acme Inc" },
      }),
    ),
  ),
  ...zone("public", "/website/catalog").map((p) =>
    http.get(p, () => HttpResponse.json({ data: [KURTA], page: { page: 1, pageSize: 24, totalCount: 1, totalPages: 1 } })),
  ),
  ...zone("public", "/website/categories").map((p) => http.get(p, () => HttpResponse.json({ data: ["Kurta"] }))),
  ...zone("public", "/website/item").map((p) =>
    http.get(p, ({ request }) =>
      new URL(request.url).searchParams.get("code")?.toUpperCase() === ITEM.code ? HttpResponse.json({ data: ITEM }) : notFound("Item"),
    ),
  ),
  ...zone("admin", "/website").map((p) => http.get(p, () => HttpResponse.json({ data: content }))),
  ...zone("admin", "/website").map((p) =>
    http.patch(p, async ({ request }) => {
      content = { ...content, ...((await request.json()) as Partial<WebsiteContent>) };
      return HttpResponse.json({ data: content });
    }),
  ),
];
