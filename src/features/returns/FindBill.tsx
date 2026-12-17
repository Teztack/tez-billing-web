"use client";

import { useState, type KeyboardEvent } from "react";
import { findBillsForReturn, type BillMatch } from "@/api/account/returns.api";
import { SearchIcon } from "@/assets/icons";
import { TextInput } from "@/components/ui";
import { formatInr } from "@/lib/retail";

/* Find the original bill: scan or type the invoice number, or type the customer's phone. */

const MIN_QUERY = 3;

const whenText = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "");

export function FindBill({ slug, onPick }: { slug: string; onPick: (billId: string) => void }) {
  const [text, setText] = useState("");
  const [matches, setMatches] = useState<BillMatch[]>([]);
  const [message, setMessage] = useState<string | undefined>();

  async function search(query: string) {
    const found = await findBillsForReturn(slug, query);
    setMatches(found);
    setMessage(found.length === 0 ? "No saved bill matches — check the number, or try the customer's phone" : undefined);
    if (found.length === 1 && found[0]) onPick(found[0].id);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || text.trim().length < MIN_QUERY) return;
    event.preventDefault();
    search(text.trim()).catch((err: unknown) => setMessage(err instanceof Error ? err.message : "Search failed"));
  }

  return (
    <div className="flex flex-col gap-3">
      <TextInput
        label="Invoice number or customer phone"
        icon={SearchIcon}
        value={text}
        onChange={setText}
        onKeyDown={onKeyDown}
        placeholder="KRM/26-27/000123 or 98765 43210, then Enter"
        error={message}
      />
      {matches.length > 1 ? (
        <ul aria-label="Matching bills" className="flex flex-col divide-y divide-line overflow-hidden rounded-control border border-line">
          {matches.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => onPick(m.id)}
                className="flex w-full justify-between gap-3 p-3 text-left text-sm transition-colors hover:bg-surface-sunken"
              >
                <span className="font-medium text-fg">{m.invoiceNumber}</span>
                <span className="text-muted tabular-nums">
                  {whenText(m.finalizedAt)} · {formatInr(m.totalMinor)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
