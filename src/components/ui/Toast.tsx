"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, X, type Icon } from "@/assets/icons";
import { cx } from "./cx";

/*
  Short messages that arrive on their own, announced to screen readers (role="status"): a success after a dialog
  closes ("Customer added"), an error that has nowhere else to go, or a hint. One can carry an action — a link
  ("Open bill") or a button ("Undo") — that stays a little longer. Without the provider (unit tests, the store
  site) toasts are dropped, never an error.

    const toast = useToast();
    toast("Customer added");
    toast("Bill saved", { action: { label: "Open", href: "/bills/b-1" } });
    toast("Couldn't print", { tone: "error" });
*/

type Tone = "success" | "error" | "info";

export interface ToastAction {
  label: string;
  href?: string;
  onPress?: () => void;
}

export interface ToastOptions {
  tone?: Tone;
  action?: ToastAction;
}

interface ToastItem extends ToastOptions {
  id: number;
  message: string;
}

type Notify = (message: string, options?: ToastOptions) => void;

const ToastContext = createContext<Notify>(() => undefined);
const SHOW_MS = 4000;
const WITH_ACTION_MS = 7000;
const MAX_TOASTS = 3;
const OFFSET_PX = 16;

const LOOK: Record<Tone, { icon: Icon; className: string }> = {
  success: { icon: CircleCheck, className: "border-line bg-primary text-primary-fg" },
  info: { icon: Info, className: "border-line bg-primary text-primary-fg" },
  error: { icon: CircleAlert, className: "border-line-strong bg-surface-raised text-danger" },
};

export const useToast = (): Notify => useContext(ToastContext);

function ActionView({ action, onDone }: { action: ToastAction; onDone: () => void }) {
  const className = "shrink-0 rounded-control px-2 py-1 text-sm font-semibold underline underline-offset-4 hover:no-underline";
  if (action.href) {
    return (
      <Link href={action.href} onClick={onDone} className={className}>
        {action.label}
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        action.onPress?.();
        onDone();
      }}
      className={className}
    >
      {action.label}
    </button>
  );
}

function ToastView({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const look = LOOK[toast.tone ?? "success"];
  const IconComponent = look.icon;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: OFFSET_PX }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: OFFSET_PX }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className={cx("pointer-events-auto flex items-center gap-3 rounded-card border px-4 py-3 text-sm shadow-pop", look.className)}
    >
      <IconComponent aria-hidden className="size-4" />
      <span className="min-w-0 flex-1">{toast.message}</span>
      {toast.action ? <ActionView action={toast.action} onDone={onDismiss} /> : null}
      <button type="button" aria-label="Dismiss" onClick={onDismiss} className="grid size-7 place-items-center rounded-control opacity-80 hover:opacity-100">
        <X aria-hidden className="size-4" />
      </button>
    </motion.div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const next = useRef(1);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const notify = useCallback<Notify>(
    (message, options) => {
      const id = next.current++;
      setToasts((all) => [...all.slice(-(MAX_TOASTS - 1)), { id, message, ...options }]);
      window.setTimeout(() => dismiss(id), options?.action ? WITH_ACTION_MS : SHOW_MS);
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
            <ToastView key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
