"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { lookupBarcode, searchItems } from "@/api/account/billing.api";
import type { LookupItem } from "@/api/retail.types";
import { TextInput } from "@/components/ui";
import { BarcodeIcon } from "@/assets/icons";
import { ApiError } from "@/lib/api-client";
import { axesText, formatInr } from "@/lib/retail";

/*
  Scan or search. A scanner types the barcode and presses Enter → exact lookup.
  Anything else (name, style code, SKU) → a short result list to pick from.
  Focus returns here after every add, so the next scan just works.
*/

const BARCODE = /^[0-9A-Za-z-]{6,32}$/;
const DIGITS = /^\d+$/;
const NOT_FOUND = 404;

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

export function ItemSearch({ slug, onAdd }: { slug: string; onAdd: (item: LookupItem) => void }) {
  const [text, setText] = useState("");
  const [results, setResults] = useState<LookupItem[]>([]);
  const [message, setMessage] = useState<string | undefined>();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => input.current?.focus(), []);

  function add(item: LookupItem) {
    onAdd(item);
    setText("");
    setResults([]);
    setMessage(undefined);
    input.current?.focus();
  }

  async function find(query: string) {
    const hit = await tryBarcode(slug, query);
    if (hit) return add(hit);
    const found = await searchItems(slug, query);
    if (found.length === 1 && found[0]) return add(found[0]);
    setResults(found);
    setMessage(found.length === 0 ? `Nothing matches "${query}"` : undefined);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || !text.trim()) return;
    event.preventDefault();
    find(text.trim()).catch((err: unknown) => setMessage(err instanceof Error ? err.message : "Search failed"));
  }

  return (
    <div className="flex flex-col gap-2">
      <TextInput
        ref={input}
        label="Scan barcode or search item"
        value={text}
        onChange={setText}
        onKeyDown={onKeyDown}
        type="search"
        icon={<BarcodeIcon />}
        isLabelHidden
        placeholder="Scan a barcode, or type name / style code / SKU and press Enter"
        error={message}
      />
      {results.length > 0 ? (
        <ul aria-label="Search results" className="max-h-72 overflow-auto rounded-lg border border-line bg-surface shadow-sm">
          {results.map((r) => (
            <li key={r.id} className="border-b border-line last:border-b-0">
              <button
                type="button"
                onClick={() => add(r)}
                className="flex w-full justify-between gap-4 p-3 text-left text-sm hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span>
                  <span className="font-medium text-fg">{r.styleName}</span> <span className="text-muted">{axesText(r.axes)}</span>
                  <span className="block text-sm text-muted">{r.sku}</span>
                </span>
                <span className="text-fg">{formatInr(r.priceMinor)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
