"use client";

import { useState, type FormEvent } from "react";
import type { WebsiteContent } from "@/api/public/website.api";
import { Button, Card, Checkbox, ErrorState, Spinner, SuccessNotice, TextArea, TextInput } from "@/components/ui";
import { tenantUrl } from "@/config/site";
import { useUpdateWebsite, useWebsiteContent } from "@/hooks/use-store-admin";
import { toWebsiteForm, toWebsitePatch, type WebsiteForm } from "./website-form";

/*
  Settings → Website: what the store's public website says, and whether it is
  live. Which items appear is set per style in the catalog ("Show on website").
*/

function Form({ slug, initial }: { slug: string; initial: WebsiteContent }) {
  const update = useUpdateWebsite(slug);
  const [form, setForm] = useState(() => toWebsiteForm(initial));
  const set = (patch: Partial<WebsiteForm>) => setForm((f) => ({ ...f, ...patch }));
  function onSubmit(event: FormEvent) {
    event.preventDefault();
    update.mutate(toWebsitePatch(form));
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2" aria-label="Website">
      <div className="sm:col-span-2">
        <Checkbox
          label="Website is live"
          hint={`Visitors see it at ${tenantUrl(slug)}`}
          isChecked={form.isPublished}
          onChange={(isPublished) => set({ isPublished })}
        />
      </div>
      <TextInput
        className="sm:col-span-2"
        label="Tagline"
        value={form.tagline}
        onChange={(tagline) => set({ tagline })}
        placeholder="Kurtas, sarees and festive wear since 1998"
      />
      <TextArea className="sm:col-span-2" label="About the store" value={form.about} onChange={(about) => set({ about })} />
      <TextInput
        label="WhatsApp number"
        type="tel"
        inputMode="tel"
        value={form.whatsapp}
        onChange={(whatsapp) => set({ whatsapp })}
        hint="With country code, e.g. 91 98765 43210"
      />
      <TextArea
        label="Opening hours"
        rows={3}
        value={form.hoursText}
        onChange={(hoursText) => set({ hoursText })}
        placeholder={"Mon–Sat: 10:00 – 21:00\nSunday: Closed"}
        hint="One line each"
      />
      <TextInput
        label="Instagram link"
        type="url"
        inputMode="url"
        value={form.instagram}
        onChange={(instagram) => set({ instagram })}
        placeholder="https://instagram.com/…"
      />
      <TextInput
        label="Facebook link"
        type="url"
        inputMode="url"
        value={form.facebook}
        onChange={(facebook) => set({ facebook })}
        placeholder="https://facebook.com/…"
      />
      <TextInput
        className="sm:col-span-2"
        label="Google Maps link"
        type="url"
        inputMode="url"
        value={form.mapsUrl}
        onChange={(mapsUrl) => set({ mapsUrl })}
        placeholder="https://maps.google.com/…"
      />
      <div className="flex flex-col gap-4 sm:col-span-2">
        {update.isSuccess ? <SuccessNotice>Website saved. Visitors see the changes within a minute.</SuccessNotice> : null}
        {update.error ? <ErrorState message={update.error.message} /> : null}
        <div>
          <Button type="submit" isLoading={update.isPending}>
            {update.isPending ? "Saving…" : "Save website"}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function WebsiteSettings({ slug }: { slug: string }) {
  const website = useWebsiteContent(slug);
  return (
    <Card
      as="section"
      title="Website"
      description="Your store’s public page: shop, contact and hours. Choose which items appear in Catalog → a style → Show on website."
    >
      {website.isPending ? <Spinner label="Loading the website" /> : null}
      {website.data ? <Form slug={slug} initial={website.data} /> : null}
      {website.error ? <ErrorState message={website.error.message} /> : null}
    </Card>
  );
}
