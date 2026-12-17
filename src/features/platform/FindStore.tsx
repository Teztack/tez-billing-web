"use client";

import { useState, type FormEvent } from "react";
import { publicEnv } from "@/config/env";
import { tenantSiteUrl } from "@/lib/tenant-host";

/* "Find your store": staff type their store's address name and go to its sign-in page. */

const DEV_PORT = "3046";
const SLUG = /^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/;

export function FindStore() {
  const [slug, setSlug] = useState("");
  const [error, setError] = useState<string | undefined>();
  const domain = publicEnv.NEXT_PUBLIC_PLATFORM_DOMAIN || "localhost";

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const value = slug.trim().toLowerCase();
    if (!SLUG.test(value)) return setError("Store names use letters, numbers and dashes, e.g. acme");
    window.location.assign(`${tenantSiteUrl(value, publicEnv.NEXT_PUBLIC_PLATFORM_DOMAIN, DEV_PORT)}/login`);
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-md flex-col gap-2" aria-label="Find your store" noValidate>
      <label htmlFor="store-slug" className="text-sm font-medium text-fg">
        Your store&apos;s address
      </label>
      <div className="flex overflow-hidden rounded-lg border border-line bg-surface shadow-sm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
        <input
          id="store-slug"
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value);
            setError(undefined);
          }}
          placeholder="your-store"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "store-slug-error" : undefined}
          className="min-h-11 min-w-0 flex-1 px-3 text-fg outline-none"
        />
        <span className="flex items-center pr-2 text-sm text-muted">.{domain}</span>
        <button type="submit" className="bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent/90">
          Sign in
        </button>
      </div>
      {error ? (
        <p id="store-slug-error" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </form>
  );
}
