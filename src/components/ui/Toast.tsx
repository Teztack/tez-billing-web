"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { CircleCheck, X } from "@/assets/icons";

/*
  Short confirmations that arrive on their own ("Customer added"), announced to screen readers (role="status").
  Used when a dialog closes on success, so the result isn't silent. Without the provider (unit tests, the store site)
  toasts are dropped, never an error.

    const toast = useToast();
    save.mutate(input, { onSuccess: () => { close(); toast("Customer added"); } });
*/

interface ToastItem {
  id: number;
  message: string;
}

type Notify = (message: string) => void;

const ToastContext = createContext<Notify>(() => undefined);
const SHOW_MS = 4000;
const MAX_TOASTS = 3;
const OFFSET_PX = 16;

export const useToast = (): Notify => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const next = useRef(1);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const notify = useCallback<Notify>(
    (message) => {
      const id = next.current++;
      setToasts((all) => [...all.slice(-(MAX_TOASTS - 1)), { id, message }]);
      window.setTimeout(() => dismiss(id), SHOW_MS);
    },
    [dismiss],
  );
  const value = useMemo(() => notify, [notify]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="no-print pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: OFFSET_PX }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: OFFSET_PX }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="pointer-events-auto flex items-center gap-3 rounded-card border border-line bg-primary px-4 py-3 text-sm text-primary-fg shadow-pop"
            >
              <CircleCheck aria-hidden className="size-4" />
              <span className="min-w-0 flex-1">{t.message}</span>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => dismiss(t.id)}
                className="grid size-7 place-items-center rounded-control opacity-80 hover:opacity-100"
              >
                <X aria-hidden className="size-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
