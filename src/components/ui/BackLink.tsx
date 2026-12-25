"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft } from "@/assets/icons";
import { previousOf, readHistory } from "@/lib/nav-history";

/*
  "Back" that goes where the person came from: the previous page in this tab with its filters and page (back to
  the dues list, not the customer list, when the customer was opened from Dues). Without history it is the fixed
  parent link. A plain link either way, so Cmd-click works.
*/
export function BackLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const [target, setTarget] = useState({ href, label });
  useEffect(() => {
    const previous = previousOf(readHistory(), pathname);
    if (!previous) return setTarget({ href, label });
    const isParent = previous.split("?")[0] === href;
    setTarget({ href: previous, label: isParent ? label : "Back" });
  }, [pathname, href, label]);
  return (
    <Link href={target.href} className="inline-flex w-fit items-center gap-1.5 rounded-control text-sm text-muted transition-colors hover:text-fg">
      <ArrowLeft aria-hidden className="size-4" />
      {target.label}
    </Link>
  );
}
