import type { OpeningHours, WebsiteContent } from "@/api/public/website.api";

/* The website settings form ↔ the API's website content. */

export interface WebsiteForm {
  isPublished: boolean;
  tagline: string;
  about: string;
  whatsapp: string;
  hoursText: string;
  instagram: string;
  facebook: string;
  mapsUrl: string;
}

const LINE_SEPARATOR = /\s*[:|]\s*/;

/** "Mon–Sat: 10:00 – 21:00" per line ↔ [{ days, hours }] */
export function parseHours(text: string): OpeningHours[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [days = line, ...rest] = line.split(LINE_SEPARATOR);
      return { days: days.trim(), hours: rest.join(":").trim() || "Open" };
    });
}

const hoursText = (hours: OpeningHours[]) => hours.map((h) => `${h.days}: ${h.hours}`).join("\n");

export const toWebsiteForm = (w: WebsiteContent): WebsiteForm => ({
  isPublished: w.isPublished,
  tagline: w.tagline,
  about: w.about,
  whatsapp: w.whatsapp,
  hoursText: hoursText(w.hours),
  instagram: w.links.instagram ?? "",
  facebook: w.links.facebook ?? "",
  mapsUrl: w.links.mapsUrl ?? "",
});

const optional = (value: string) => (value.trim() ? value.trim() : undefined);

export const toWebsitePatch = (f: WebsiteForm): Partial<WebsiteContent> => ({
  isPublished: f.isPublished,
  tagline: f.tagline,
  about: f.about,
  whatsapp: f.whatsapp,
  hours: parseHours(f.hoursText),
  links: { instagram: optional(f.instagram), facebook: optional(f.facebook), mapsUrl: optional(f.mapsUrl) },
});
