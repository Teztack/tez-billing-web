"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { SearchIcon } from "@/assets/icons";
import { Modal, cx } from "@/components/ui";
import { billSource, customerSource, itemSource, safely, supplierSource, type Source, type Suggestion } from "@/features/shared/search-sources";
import { useSuggestions } from "@/features/shared/SuggestSearch";

/*
  Search anything (Ctrl+K or the search bar at the top): pages by name, and customers, items, bills and suppliers
  as you type — the first few of each. Arrows move, Enter opens, Escape closes.
*/

export interface PageLink {
  href: string;
  label: string;
}

const GROUPS: Array<{ title: string; source: Source }> = [
  { title: "Customers", source: customerSource },
  { title: "Items", source: itemSource },
  { title: "Bills", source: billSource },
  { title: "Suppliers", source: supplierSource },
];

/** All the record sources asked at once (each one failing quietly). */
const everything: Source = async (slug, q) => {
  const found = await Promise.all(
    GROUPS.map((g) => safely(g.source)(slug, q).then((rows) => rows.map((r) => ({ ...r, hint: [g.title.slice(0, -1), r.hint].filter(Boolean).join(" · ") })))),
  );
  return found.flat();
};

function Results({ rows, active, onPick }: { rows: Suggestion[]; active: number; onPick: (s: Suggestion) => void }) {
  if (rows.length === 0) return <p className="px-2 py-6 text-center text-sm text-muted">Type a name, phone, item, bill number or page.</p>;
  return (
    <ul role="listbox" aria-label="Results" className="flex flex-col gap-0.5">
      {rows.map((r, i) => (
        <li key={`${r.href}-${r.id}`} role="option" aria-selected={i === active}>
          <button
            type="button"
            onClick={() => onPick(r)}
            className={cx("flex w-full flex-col rounded-control px-3 py-2 text-left text-sm hover:bg-surface-sunken", i === active && "bg-surface-sunken")}
          >
            <span className="font-medium text-fg">{r.label}</span>
            {r.hint ? <span className="text-xs text-muted">{r.hint}</span> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

function PaletteBody({ slug, pages, onClose }: { slug: string; pages: PageLink[]; onClose: () => void }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const records = useSuggestions(slug, everything, text);
  const q = text.trim().toLowerCase();
  const pageRows = useMemo(
    () => (q ? pages.filter((p) => p.label.toLowerCase().includes(q)).map((p) => ({ id: p.href, label: p.label, hint: "Page", href: p.href })) : []),
    [pages, q],
  );
  const rows = [...pageRows, ...records];
  const open = (s: Suggestion) => {
    onClose();
    router.push(s.href);
  };
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (rows.length === 0 ? 0 : (a + step + rows.length) % rows.length));
    } else if (event.key === "Enter" && rows[active]) {
      event.preventDefault();
      open(rows[active]);
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <label className="relative block">
        <span className="sr-only">Search anything</span>
        <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
        <input
          type="search"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Customers, items, bills, suppliers, pages…"
          className="min-h-12 w-full rounded-control border border-line-strong bg-surface-raised pr-3 pl-9 text-base text-fg focus-visible:border-accent focus-visible:outline-none"
        />
      </label>
      <Results rows={rows} active={active} onPick={open} />
    </div>
  );
}

/** The search bar in the top bar; Ctrl+K (⌘K on a Mac) opens it from anywhere. */
export function CommandPalette({ slug, pages }: { slug: string; pages: PageLink[] }) {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex min-h-10 w-full max-w-md items-center gap-2 rounded-control border border-line bg-surface-raised px-3 text-sm text-muted shadow-card transition-colors duration-150 hover:border-line-strong"
      >
        <SearchIcon aria-hidden className="size-4" />
        <span className="flex-1 truncate text-left">Search customers, items, bills…</span>
        <kbd className="hidden rounded border border-line-strong px-1.5 py-0.5 font-mono text-xs text-muted sm:inline">Ctrl K</kbd>
      </button>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Search" size="lg">
        <PaletteBody slug={slug} pages={pages} onClose={() => setIsOpen(false)} />
      </Modal>
    </>
  );
}
