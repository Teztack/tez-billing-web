"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
  The one button. Screens use this, never the UI kit directly, so the kit can
  change in one file. Accessible by default: real <button>, visible focus ring,
  disabled state announced.
*/

export interface ButtonProps {
  children: ReactNode;
  type?: "button" | "submit";
  variant?: "primary" | "secondary";
  isDisabled?: boolean;
  onPress?: () => void;
  className?: string;
}

// Black and white only: hover underlines, disabled is a dashed outline (no grey, no opacity)
const VARIANTS = {
  primary: "border border-accent bg-accent text-accent-fg hover:underline underline-offset-4",
  secondary: "border border-line bg-surface text-fg hover:underline underline-offset-4",
};

const DISABLED = "disabled:cursor-not-allowed disabled:border-dashed disabled:bg-surface disabled:text-fg disabled:no-underline";

export function Button({ children, type = "button", variant = "primary", isDisabled, onPress, className }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onPress}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-card px-4 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        VARIANTS[variant],
        DISABLED,
        className,
      )}
    >
      {children}
    </button>
  );
}
