"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { recordVisit } from "@/lib/nav-history";

/* Records each staff page visited in this tab, for the smart Back link (lib/nav-history). Renders nothing. */
export function NavHistory() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  useEffect(() => recordVisit(query ? `${pathname}?${query}` : pathname), [pathname, query]);
  return null;
}
