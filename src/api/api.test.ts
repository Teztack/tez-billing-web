import { describe, expect, test } from "bun:test";
import type { ApiError } from "@/lib/api-client";
import { getSite } from "@/api/public/site.api";
import { lookupBarcode, quoteCart } from "@/api/account/billing.api";

const api = { baseUrl: "http://api.test" };

describe("public api", () => {
  test("site details for a tenant; unknown tenants are a 404", async () => {
    expect((await getSite("acme", api)).name).toBe("Acme Inc");
    expect(await getSite("unknown", api).catch((e: unknown) => (e as ApiError).status)).toBe(404);
  });
});

describe("counter api (mock)", () => {
  test("a barcode scan finds the item; an unknown one is an ApiError 404", async () => {
    expect((await lookupBarcode("acme", "2000000000015")).styleName).toBe("Cotton Kurta");
    expect(await lookupBarcode("acme", "0000000000000").catch((e: unknown) => (e as ApiError).status)).toBe(404);
  });

  test("a quote prices the cart", async () => {
    const quote = await quoteCart("acme", { lines: [{ variantId: "v-krt-m", qty: 2 }] });
    expect(quote.totalMinor).toBe(259_800);
  });
});
