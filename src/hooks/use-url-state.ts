"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

/*
  View state that lives in the URL (filters, tabs, page), so a view can be shared and survives a reload.
  `set` replaces the history entry and drops keys set to "" or the default.
*/
export function useUrlState<K extends string>(defaults: Record<K, string>) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const get = (key: K): string => params.get(key) ?? defaults[key];
  const set = useCallback(
    (changes: Partial<Record<K, string>>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(changes) as [K, string][]) {
        if (value === "" || value === defaults[key]) next.delete(key);
        else next.set(key, value);
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [params, pathname, router, defaults],
  );
  return { get, set };
}
