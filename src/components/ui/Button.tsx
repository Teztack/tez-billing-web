"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
  The one button (shadcn style). Screens use this, never the UI kit directly, so
  the kit can change in one file. Accessible by default: real <button>, visible
  focus ring, disabled state announced. Put an icon first in `children` with
  aria-hidden; icon-only buttons pass `label`.
*/

export interface ButtonProps {
  children: ReactNode;
  type?: "button" | "submit";
  variant?: "primary" | "secondary" | "ghost";
  size?: "md" | "sm";
  isDisabled?: boolean;
  onPress?: () => void;
  /** Accessible name for icon-only buttons. */
  label?: string;
  className?: string;
}

const VARIANTS = {
  primary: "bg-accent text-accent-fg shadow-sm hover:bg-accent/90",
  secondary: "border border-line bg-surface text-fg shadow-sm hover:bg-surface-raised",
  ghost: "text-fg hover:bg-surface-raised",
};

const SIZES = { md: "min-h-10 px-4 text-sm", sm: "min-h-8 px-3 text-sm" };

export function Button({ children, type = "button", variant = "primary", size = "md", isDisabled, onPress, label, className }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onPress}
      aria-label={label}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
    >
      {children}
    </button>
  );
}
