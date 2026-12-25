"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, type Icon } from "@/assets/icons";
import { cx } from "./cx";

/*
  A small list of actions behind one button: a row's actions in a table ("⋯"), or a page's less common actions.
  Opens below the button (above it when there's no room), works by keyboard (arrows, Home/End, Escape) and closes
  on a pick or a click outside. It floats on the page (or inside the open dialog), so a table's scroll can't clip it.

    <Menu label="Actions for KRT-101" items={[{ label: "Edit", onSelect: edit }, { label: "Archive", onSelect: archive, isDanger: true }]} />
*/

export interface MenuItem {
  label: string;
  icon?: Icon;
  /** A link item (navigation). */
  href?: string;
  onSelect?: () => void;
  isDanger?: boolean;
  isDisabled?: boolean;
}

interface Place {
  top: number;
  left: number;
  isAbove: boolean;
}

const MENU_WIDTH_PX = 208;
const GAP_PX = 6;
const ROOM_PX = 240;
const EDGE_PX = 8;

function placeBelow(trigger: HTMLElement): Place {
  const r = trigger.getBoundingClientRect();
  const isAbove = window.innerHeight - r.bottom < ROOM_PX && r.top > ROOM_PX;
  const left = Math.min(Math.max(r.right - MENU_WIDTH_PX, EDGE_PX), window.innerWidth - MENU_WIDTH_PX - EDGE_PX);
  return { top: isAbove ? r.top - GAP_PX : r.bottom + GAP_PX, left, isAbove };
}

function focusItem(list: HTMLElement | null, move: (index: number, count: number) => number) {
  const items = [...(list?.querySelectorAll<HTMLElement>("[role=menuitem]:not([aria-disabled=true])") ?? [])];
  if (items.length === 0) return;
  const current = items.indexOf(document.activeElement as HTMLElement);
  items[move(current, items.length)]?.focus();
}

const KEYS: Record<string, (i: number, n: number) => number> = {
  ArrowDown: (i, n) => (i + 1) % n,
  ArrowUp: (i, n) => (i - 1 + n) % n,
  Home: () => 0,
  End: (_i, n) => n - 1,
};

function ItemView({ item, onPick }: { item: MenuItem; onPick: () => void }) {
  const IconComponent = item.icon;
  const className = cx(
    "flex min-h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-left text-sm transition-colors duration-150 focus:bg-surface-sunken focus:outline-none hover:bg-surface-sunken",
    item.isDanger ? "text-danger" : "text-fg",
    item.isDisabled && "pointer-events-none opacity-55",
  );
  const content = (
    <>
      {IconComponent ? <IconComponent aria-hidden className="size-4 text-muted" /> : null}
      {item.label}
    </>
  );
  if (item.href) {
    return (
      <Link role="menuitem" href={item.href} onClick={onPick} className={className} tabIndex={-1}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      aria-disabled={item.isDisabled || undefined}
      onClick={() => {
        onPick();
        item.onSelect?.();
      }}
      className={className}
    >
      {content}
    </button>
  );
}

function useCloseOnOutside(isOpen: boolean, refs: Array<React.RefObject<HTMLElement | null>>, close: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const onDown = (event: PointerEvent) => {
      if (refs.some((r) => r.current?.contains(event.target as Node))) return;
      close();
    };
    const onScroll = () => close();
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", onScroll);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [isOpen, refs, close]);
}

/** Where the menu floats: inside the open dialog when there is one (the top layer), else the page. */
const hostFor = (trigger: HTMLElement | null): HTMLElement | null => (typeof document === "undefined" ? null : (trigger?.closest("dialog") ?? document.body));

export function Menu({ label, items, trigger }: { label: string; items: MenuItem[]; trigger?: ReactNode }) {
  const [place, setPlace] = useState<Place | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [refs] = useState(() => [button, list]);
  const id = useId();
  const isOpen = place !== null;
  const close = () => setPlace(null);
  useCloseOnOutside(isOpen, refs, close);
  useLayoutEffect(() => {
    if (isOpen) focusItem(list.current, () => 0);
  }, [isOpen]);
  function onKeyDown(event: KeyboardEvent) {
    const move = KEYS[event.key];
    if (move) {
      event.preventDefault();
      return focusItem(list.current, move);
    }
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      close();
      button.current?.focus();
    }
  }
  const host = hostFor(button.current);
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={trigger ? undefined : label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        onClick={() => (isOpen ? close() : button.current && setPlace(placeBelow(button.current)))}
        className="relative z-10 inline-flex min-h-9 items-center gap-2 rounded-control px-2 text-sm font-medium text-muted transition-colors duration-150 hover:bg-surface-sunken hover:text-fg"
      >
        {trigger ?? <MoreHorizontal aria-hidden className="size-4" />}
      </button>
      {host
        ? createPortal(
            <AnimatePresence>
              {place ? (
                <motion.div
                  ref={list}
                  id={id}
                  role="menu"
                  aria-label={label}
                  onKeyDown={onKeyDown}
                  initial={{ opacity: 0, y: place.isAbove ? GAP_PX : -GAP_PX, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.12, ease: "easeOut" }}
                  style={{ top: place.top, left: place.left, width: MENU_WIDTH_PX, translate: place.isAbove ? "0 -100%" : undefined }}
                  className="fixed z-50 flex flex-col gap-0.5 rounded-card border border-line bg-surface-raised p-1 shadow-pop"
                >
                  {items.map((item) => (
                    <ItemView key={item.label} item={item} onPick={close} />
                  ))}
                </motion.div>
              ) : null}
            </AnimatePresence>,
            host,
          )
        : null}
    </>
  );
}
