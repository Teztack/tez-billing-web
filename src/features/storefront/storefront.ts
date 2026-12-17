import type { CatalogCard } from "@/api/public/website.api";
import { formatInr } from "@/lib/retail";

/* Small helpers for the store's public pages (no React). */

/** "₹999.00" or "₹999.00 – ₹1,299.00" */
export const priceRange = (card: Pick<CatalogCard, "minPriceMinor" | "maxPriceMinor">): string =>
  card.minPriceMinor === card.maxPriceMinor ? formatInr(card.minPriceMinor) : `${formatInr(card.minPriceMinor)} – ${formatInr(card.maxPriceMinor)}`;

/** A wa.me link that opens a chat with the store, with the message typed in. */
export const whatsappLink = (number: string, message: string): string => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

/** The message a customer sends about one item. */
export const askAboutItem = (name: string, code: string): string => `Hi! Is ${name} (${code}) available?`;
