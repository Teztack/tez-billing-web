import { describe, expect, test } from "bun:test";
import { askAboutItem, priceRange, whatsappLink } from "./storefront";

describe("storefront helpers", () => {
  test("one price, or a range", () => {
    expect(priceRange({ minPriceMinor: 99_900, maxPriceMinor: 99_900 })).toBe("₹999.00");
    expect(priceRange({ minPriceMinor: 99_900, maxPriceMinor: 129_900 })).toBe("₹999.00 – ₹1,299.00");
  });

  test("WhatsApp links use digits only and carry the message", () => {
    expect(whatsappLink("+91 98765 43210", askAboutItem("Kurta", "KRT-1"))).toBe("https://wa.me/919876543210?text=Hi!%20Is%20Kurta%20(KRT-1)%20available%3F");
  });
});
