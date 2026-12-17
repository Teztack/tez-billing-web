"use client";

import { useState, type FormEvent } from "react";
import type { OpeningHours, WebsiteContent } from "@/api/public/website.api";
import { Button, Card, ErrorState, Spinner, TextInput } from "@/components/ui";
import { inputClass } from "@/components/ui/TextInput";
import { tenantUrl } from "@/config/site";
import { useWebsiteContent, useUpdateWebsite } from "@/hooks/use-store-admin";

/*
  Settings → Website: what the store's public website says, and whether it is
  live. Which items appear is set per style in the catalog ("Show on website").
*/

interface Form {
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

const toForm = (w: WebsiteContent): Form => ({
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

const toPatch = (f: Form): Partial<WebsiteContent> => ({
  isPublished: f.isPublished,
  tagline: f.tagline,
  about: f.about,
  whatsapp: f.whatsapp,
  hours: parseHours(f.hoursText),
  links: { instagram: optional(f.instagram), facebook: optional(f.facebook), mapsUrl: optional(f.mapsUrl) },
});

function WebsiteForm({ slug, initial }: { slug: string; initial: WebsiteContent }) {
  const update = useUpdateWebsite(slug);
  const [form, setForm] = useState(() => toForm(initial));
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  function onSubmit(event: FormEvent) {
    event.preventDefault();
    update.mutate(toPatch(form));
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2" aria-label="Website">
      <label className="flex items-center gap-2 text-sm text-fg sm:col-span-2">
        <input type="checkbox" checked={form.isPublished} onChange={(e) => set({ isPublished: e.target.checked })} className="size-4 accent-accent" />
        Website is live at <span className="font-medium">{tenantUrl(slug)}</span>
      </label>
      <TextInput
        className="sm:col-span-2"
        label="Tagline"
        value={form.tagline}
        onChange={(tagline) => set({ tagline })}
        placeholder="Kurtas, sarees and festive wear since 1998"
      />
      <label className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="text-xs font-medium text-muted">About the store</span>
        <textarea value={form.about} onChange={(e) => set({ about: e.target.value })} rows={4} className={`${inputClass} py-2`} />
      </label>
      <TextInput
        label="WhatsApp number"
        type="tel"
        value={form.whatsapp}
        onChange={(whatsapp) => set({ whatsapp })}
        hint="With country code, e.g. 91 98765 43210"
      />
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted">Opening hours (one line each)</span>
        <textarea
          value={form.hoursText}
          onChange={(e) => set({ hoursText: e.target.value })}
          rows={3}
          placeholder={"Mon–Sat: 10:00 – 21:00\nSunday: Closed"}
          className={`${inputClass} py-2`}
        />
      </label>
      <TextInput label="Instagram link" value={form.instagram} onChange={(instagram) => set({ instagram })} placeholder="https://instagram.com/…" />
      <TextInput label="Facebook link" value={form.facebook} onChange={(facebook) => set({ facebook })} placeholder="https://facebook.com/…" />
      <TextInput
        className="sm:col-span-2"
        label="Google Maps link"
        value={form.mapsUrl}
        onChange={(mapsUrl) => set({ mapsUrl })}
        placeholder="https://maps.google.com/…"
      />
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" isDisabled={update.isPending}>
          {update.isPending ? "Saving…" : "Save website"}
        </Button>
        {update.isSuccess ? (
          <p role="status" className="text-sm text-fg">
            Saved.
          </p>
        ) : null}
      </div>
      {update.error ? <ErrorState message={update.error.message} /> : null}
    </form>
  );
}

export function WebsiteSettings({ slug }: { slug: string }) {
  const website = useWebsiteContent(slug);
  return (
    <Card
      as="section"
      title="Website"
      description="Your store's public page: shop, contact and hours. Choose which items appear in Catalog → a style → Show on website."
    >
      {website.isPending ? <Spinner label="Loading the website" /> : null}
      {website.data ? <WebsiteForm slug={slug} initial={website.data} /> : null}
      {website.error ? <ErrorState message={website.error.message} /> : null}
    </Card>
  );
}
