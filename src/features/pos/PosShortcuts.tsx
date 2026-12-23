"use client";

import { useEffect, useRef } from "react";
import { CUSTOMER_PHONE_ID } from "./CustomerPanel";
import { ITEM_SEARCH_ID } from "@/features/shared/ItemSearch";

/*
  Keyboard shortcuts for a fast counter (a scanner in one hand, the keyboard in the other):
    F2 scan / search    F4 customer's phone    F8 hold the bill    F9 save & print
  They work from anywhere on the counter screen except while a dialog is open.
*/

export interface ShortcutActions {
  canHold: boolean;
  canSave: boolean;
  onHold: () => void;
  onSave: () => void;
}

const focus = (id: string) => document.getElementById(id)?.focus();
const isDialogOpen = () => document.querySelector("dialog[open]") !== null;

export function usePosShortcuts(actions: ShortcutActions) {
  const latest = useRef(actions);
  latest.current = actions;
  useEffect(() => {
    const keys: Record<string, () => void> = {
      F2: () => focus(ITEM_SEARCH_ID),
      F4: () => focus(CUSTOMER_PHONE_ID),
      F8: () => latest.current.canHold && latest.current.onHold(),
      F9: () => latest.current.canSave && latest.current.onSave(),
    };
    const onKey = (event: KeyboardEvent) => {
      const run = keys[event.key];
      if (!run || isDialogOpen()) return;
      event.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

const HINTS: Array<[string, string]> = [
  ["F2", "search"],
  ["F4", "customer"],
  ["F8", "hold"],
  ["F9", "save & print"],
];

export function ShortcutHints() {
  return (
    <p className="hidden flex-wrap items-center gap-x-3 gap-y-1 text-xs text-subtle lg:flex" aria-label="Keyboard shortcuts">
      {HINTS.map(([key, what]) => (
        <span key={key} className="inline-flex items-center gap-1">
          <kbd className="rounded border border-line-strong bg-surface-raised px-1.5 py-0.5 font-mono text-xs text-fg">{key}</kbd>
          {what}
        </span>
      ))}
    </p>
  );
}

export { ITEM_SEARCH_ID };
