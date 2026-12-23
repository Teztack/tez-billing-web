"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu as MenuIcon } from "@/assets/icons";
import { Modal } from "@/components/ui";

/*
  Phones: the top bar's menu button and the store; the full menu opens as a sheet from the left and closes when a
  page is picked. The menu itself is rendered by the server and passed in.
*/
export function MobileNav({ brand, children }: { brand: ReactNode; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setIsOpen(false), [pathname]);
  return (
    <div className="flex min-w-0 items-center gap-2 md:hidden">
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        className="grid size-10 shrink-0 place-items-center rounded-control text-fg transition-colors duration-150 hover:bg-surface-sunken"
      >
        <MenuIcon aria-hidden className="size-5" />
      </button>
      <div className="min-w-0">{brand}</div>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Menu" side="left">
        <div className="flex h-full flex-col">{children}</div>
      </Modal>
    </div>
  );
}
