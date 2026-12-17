"use client";

import { useState, type FormEvent } from "react";
import { Button, cx } from "@/components/ui";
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
    <form onSubmit={onSubmit} className="flex w-full max-w-md flex-col gap-1.5" aria-label="Find your store" noValidate>
      <label htmlFor="store-slug" className="text-sm font-medium text-fg">
        Your store’s address
      </label>
      <div className="flex gap-2">
        <div
          className={cx(
            "flex min-h-11 flex-1 items-center rounded-control border bg-surface-raised shadow-card transition-[border-color,box-shadow] duration-150 focus-within:border-accent focus-within:ring-3 focus-within:ring-accent-soft",
            error ? "border-danger" : "border-line-strong",
          )}
        >
          <input
            id="store-slug"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setError(undefined);
            }}
            placeholder="your-store"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "store-slug-error" : "store-slug-hint"}
            className="min-w-0 flex-1 bg-transparent px-3 text-sm text-fg outline-none placeholder:text-subtle"
          />
          <span className="pr-3 text-sm text-subtle">.{domain}</span>
        </div>
        <Button type="submit">Sign in</Button>
      </div>
      {error ? (
        <p id="store-slug-error" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : (
        <p id="store-slug-hint" className="text-xs text-subtle">
          The name in your store’s web address, e.g. acme
        </p>
      )}
    </form>
  );
}
