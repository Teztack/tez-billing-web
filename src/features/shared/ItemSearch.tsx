"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { lookupBarcode, searchItems } from "@/api/account/billing.api";
import type { LookupItem } from "@/api/retail.types";
import { TextInput, cx } from "@/components/ui";
import { BarcodeIcon } from "@/assets/icons";
import { ApiError } from "@/lib/api-client";
import { CameraScanButton } from "./CameraScan";
import { axesText, formatInr } from "@/lib/retail";

/*
  Scan or search. A scanner types the barcode and presses Enter → exact lookup. Typing a name, style code or SKU
  shows suggestions as you type (after a short pause); arrows move through them and Enter adds the highlighted
  one. Escape clears. The camera button scans with the phone or laptop camera instead (ADR-0005). Focus returns here after every add, so the next scan just works. The box has the id
  "item-search" so a shortcut (F2) can jump to it.
*/

const BARCODE = /^[0-9A-Za-z-]{6,32}$/;
const DIGITS = /^\d+$/;
const NOT_FOUND = 404;
const SUGGEST_DELAY_MS = 250;
const MIN_SUGGEST = 2;
export const ITEM_SEARCH_ID = "item-search";

/** The item with this barcode, or null when no item has it (other failures still throw). */
async function tryBarcode(slug: string, code: string): Promise<LookupItem | null> {
  if (!DIGITS.test(code) || !BARCODE.test(code)) return null;
  try {
    return await lookupBarcode(slug, code);
  } catch (err) {
    if (err instanceof ApiError && err.status === NOT_FOUND) return null;
    throw err;
  }
}

/** Suggestions while typing words (not digits: those are usually a barcode being scanned). */
function useSuggestions(slug: string, text: string, onResults: (found: LookupItem[]) => void) {
  useEffect(() => {
    const q = text.trim();
    if (q.length < MIN_SUGGEST || DIGITS.test(q)) return;
    const timer = setTimeout(() => {
      searchItems(slug, q)
        .then(onResults)
        .catch(() => undefined);
    }, SUGGEST_DELAY_MS);
    return () => clearTimeout(timer);
    // onResults is a state setter wrapper; the text is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, text]);
}

function Results({ results, active, onPick }: { results: LookupItem[]; active: number; onPick: (item: LookupItem) => void }) {
  return (
    <ul aria-label="Search results" className="max-h-72 overflow-auto rounded-control border border-line bg-surface-raised shadow-pop">
      {results.map((r, i) => (
        <li key={r.id} className="border-b border-line last:border-b-0">
          <button
            type="button"
            onClick={() => onPick(r)}
            className={cx(
              "flex w-full justify-between gap-4 p-3 text-left text-sm transition-colors hover:bg-surface-sunken",
              i === active && "bg-surface-sunken",
            )}
          >
            <span>
              <span className="font-medium text-fg">{r.styleName}</span> <span className="text-muted">{axesText(r.axes)}</span>
              <span className="block text-xs text-subtle">{r.sku}</span>
            </span>
            <span className="text-fg tabular-nums">{formatInr(r.priceMinor)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ItemSearch({ slug, onAdd }: { slug: string; onAdd: (item: LookupItem) => void }) {
  const [text, setText] = useState("");
  const [results, setResults] = useState<LookupItem[]>([]);
  const [active, setActive] = useState(-1);
  const [message, setMessage] = useState<string | undefined>();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => input.current?.focus(), []);
  useSuggestions(slug, text, (found) => {
    setResults(found);
    setActive(found.length > 0 ? 0 : -1);
  });

  function clear() {
    setText("");
    setResults([]);
    setActive(-1);
    setMessage(undefined);
  }

  function add(item: LookupItem) {
    onAdd(item);
    clear();
    input.current?.focus();
  }

  async function find(query: string) {
    const hit = await tryBarcode(slug, query);
    if (hit) return add(hit);
    const found = await searchItems(slug, query);
    if (found.length === 1 && found[0]) return add(found[0]);
    setResults(found);
    setActive(found.length > 0 ? 0 : -1);
    setMessage(found.length === 0 ? `Nothing matches "${query}"` : undefined);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") return clear();
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && results.length > 0) {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      return setActive((a) => (a + step + results.length) % results.length);
    }
    if (event.key !== "Enter" || !text.trim()) return;
    event.preventDefault();
    const picked = results[active];
    if (picked && !DIGITS.test(text.trim())) return add(picked);
    find(text.trim()).catch((err: unknown) => setMessage(err instanceof Error ? err.message : "Search failed"));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-2">
        <TextInput
          className="min-w-0 flex-1"
          ref={input}
          id={ITEM_SEARCH_ID}
          label="Scan barcode or search item"
          value={text}
          onChange={(next) => {
            setText(next);
            if (!next.trim()) setResults([]);
          }}
          onKeyDown={onKeyDown}
          type="search"
          icon={BarcodeIcon}
          isLabelHidden
          placeholder="Scan a barcode, or type a name, style code or SKU"
          error={message}
        />
        <CameraScanButton onCode={(code) => find(code.trim()).catch((err: unknown) => setMessage(err instanceof Error ? err.message : "Search failed"))} />
      </div>
      {results.length > 0 ? <Results results={results} active={active} onPick={add} /> : null}
    </div>
  );
}
