"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "@/assets/icons";
import { cx } from "./cx";

/*
  A dialog for a form or a decision, over the page (ADR-0004). A native <dialog> opened with showModal(), so focus
  stays inside, Escape closes it and the page behind is inert; Motion animates it in and out. The body scrolls on its
  own and the footer (the actions) always stays in view.

    <Modal isOpen={isOpen} onClose={close} title="Add a customer" footer={<Button type="submit" form={formId}>Save</Button>}>
      <form id={formId} onSubmit={…}>…</form>
    </Modal>

  side="right" opens a sheet from the right for long forms (a purchase, a new style); side="left" is the phone menu.
*/

type Size = "sm" | "md" | "lg" | "xl";
type Side = "center" | "right" | "left";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** The actions, pinned under the body. */
  footer?: ReactNode;
  size?: Size;
  side?: Side;
  /** A label for the dialog when the title is not a plain heading (rare). */
  label?: string;
}

const WIDTH: Record<Size, string> = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" };
const DURATION_S = 0.18;
const OFFSET_PX = 24;

const FROM: Record<Side, { x?: number; y?: number; scale?: number }> = {
  center: { y: OFFSET_PX, scale: 0.98 },
  right: { x: OFFSET_PX * 2 },
  left: { x: -OFFSET_PX * 2 },
};

const PLACE: Record<Side, string> = {
  center: "items-end justify-center sm:items-center sm:p-4",
  right: "justify-end",
  left: "justify-start",
};

const PANEL: Record<Side, string> = {
  center: "max-h-full w-full rounded-t-card sm:rounded-card",
  right: "h-full w-full sm:rounded-l-card",
  left: "h-full w-full max-w-xs rounded-r-card",
};

/** Keeps the page behind from scrolling while any dialog is open. */
function useScrollLock() {
  useEffect(() => {
    const root = document.documentElement;
    const count = Number(root.dataset.dialogs ?? "0") + 1;
    root.dataset.dialogs = String(count);
    root.style.overflow = "hidden";
    return () => {
      const left = Number(root.dataset.dialogs ?? "1") - 1;
      root.dataset.dialogs = String(left);
      if (left <= 0) root.style.overflow = "";
    };
  }, []);
}

/** The first field in the body, so typing starts there (not on the Close button, which comes first). */
const FIRST_FIELD = ["input:not([type=hidden]):not([type=file])", "select", "textarea"].map((f) => `[data-dialog-body] ${f}:not([disabled])`).join(", ");

function useShowModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || el.open) return;
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
    el.querySelector<HTMLElement>(FIRST_FIELD)?.focus();
    return () => {
      if (typeof el.close === "function" && el.open) el.close();
    };
  }, []);
  return ref;
}

function Header({ titleId, title, description, onClose }: { titleId: string; title: ReactNode; description?: ReactNode; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 id={titleId} className="text-base font-semibold text-fg">
          {title}
        </h2>
        {description ? <div className="mt-0.5 text-sm text-muted">{description}</div> : null}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="-mt-1 -mr-2 grid size-9 shrink-0 place-items-center rounded-control text-muted transition-colors duration-150 hover:bg-surface-sunken hover:text-fg"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}

function Frame({ onClose, title, description, children, footer, size = "md", side = "center", label }: Omit<ModalProps, "isOpen">) {
  const ref = useShowModal();
  const titleId = useId();
  useScrollLock();
  const transition = { duration: DURATION_S, ease: "easeOut" as const };
  return (
    <dialog
      ref={ref}
      aria-labelledby={label ? undefined : titleId}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      <motion.div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-fg/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={transition}
      />
      <div className={cx("pointer-events-none relative flex h-full", PLACE[side])}>
        <motion.div
          className={cx("pointer-events-auto flex flex-col bg-surface-raised shadow-pop", PANEL[side], side !== "left" && WIDTH[size])}
          initial={{ opacity: 0, ...FROM[side] }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={{ opacity: 0, ...FROM[side] }}
          transition={transition}
        >
          <Header titleId={titleId} title={title} description={description} onClose={onClose} />
          {/* A card inside a dialog loses its frame: the dialog is the frame (no cards in cards) */}
          <div
            data-dialog-body
            className="min-h-0 flex-1 overflow-y-auto px-5 py-5 [&_.tz-card]:border-0 [&_.tz-card]:bg-transparent [&_.tz-card]:p-0 [&_.tz-card]:shadow-none"
          >
            {children}
          </div>
          {footer ? <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">{footer}</div> : null}
        </motion.div>
      </div>
    </dialog>
  );
}

export function Modal({ isOpen, ...props }: ModalProps) {
  return <AnimatePresence>{isOpen ? <Frame key="modal" {...props} /> : null}</AnimatePresence>;
}
