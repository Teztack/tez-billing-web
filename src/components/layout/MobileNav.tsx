"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu as MenuIcon } from "@/assets/icons";
import { Modal } from "@/components/ui";

/*
  Phones: a top bar with the store and a menu button; the sidebar opens as a sheet from the left and closes when a
  page is picked. The sidebar itself is rendered by the server and passed in.
*/
export function MobileNav({ brand, children }: { brand: ReactNode; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <div className="no-print sticky top-0 z-40 flex items-center gap-2 border-b border-line bg-surface/95 px-3 py-2 backdrop-blur-sm md:hidden">
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={isOpen}
        onClick={() => setOpen(true)}
        className="grid size-10 place-items-center rounded-control text-fg transition-colors duration-150 hover:bg-surface-sunken"
      >
        <MenuIcon aria-hidden className="size-5" />
      </button>
      <div className="min-w-0 flex-1">{brand}</div>
      <Modal isOpen={isOpen} onClose={() => setOpen(false)} title="Menu" side="left">
        {children}
      </Modal>
    </div>
  );
}
