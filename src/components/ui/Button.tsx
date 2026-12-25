import Link from "next/link";
import type { ReactNode } from "react";
import { Loader2, type Icon } from "@/assets/icons";
import { cx } from "./cx";

/*
  The one button. Screens use this, never the UI kit directly, so the kit can change in one file.
  Accessible by default: real <button>, visible focus ring, disabled state announced.

    <Button icon={Plus}>New project</Button>            primary: the one main action of a view
    <Button variant="secondary">Cancel</Button>          secondary: every other action
    <Button variant="ghost" size="sm">Edit</Button>      ghost: low emphasis, in lists and toolbars
    <Button variant="danger">Delete</Button>             danger: destructive, always with a clear label
*/

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

export interface ButtonProps {
  children: ReactNode;
  type?: "button" | "submit";
  variant?: Variant;
  size?: Size;
  /** A Lucide icon shown before the label (decorative). */
  icon?: Icon;
  isDisabled?: boolean;
  /** Accessible name for an icon-only button (the icon is then the only child). */
  label?: string;
  /** Shows a spinner and disables the button; keep a label that says what happens ("Saving…"). */
  isLoading?: boolean;
  isFullWidth?: boolean;
  onPress?: () => void;
  /** The id of the form this submit button belongs to (a dialog footer submitting the form in its body). */
  form?: string;
  className?: string;
}

const BASE =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-55 [&_svg]:size-4";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-primary-fg shadow-card hover:bg-primary-hover",
  secondary: "border border-line-strong bg-surface-raised text-fg shadow-card hover:bg-surface-sunken",
  ghost: "text-muted hover:bg-surface-sunken hover:text-fg",
  danger: "border border-line-strong bg-surface-raised text-danger shadow-card hover:bg-danger-soft",
};

const SIZES: Record<Size, string> = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-4 text-sm",
};

/** The classes of a button, for a link that looks like one (see LinkButton). */
export const buttonClasses = (variant: Variant = "primary", size: Size = "md", className?: string): string =>
  cx(BASE, VARIANTS[variant], SIZES[size], className);

function Content({ icon: IconComponent, isLoading, children }: Pick<ButtonProps, "icon" | "isLoading" | "children">) {
  if (isLoading) {
    return (
      <>
        <Loader2 aria-hidden className="size-4 animate-spin" />
        {children}
      </>
    );
  }
  return (
    <>
      {IconComponent ? <IconComponent aria-hidden className="size-4" /> : null}
      {children}
    </>
  );
}

export function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  icon,
  label,
  isDisabled,
  isLoading,
  isFullWidth,
  onPress,
  form,
  className,
}: ButtonProps) {
  const classes = buttonClasses(variant, size, cx(isFullWidth && "w-full", className));
  return (
    <button
      type={type}
      form={form}
      disabled={isDisabled || isLoading}
      aria-busy={isLoading || undefined}
      aria-label={label}
      onClick={onPress}
      className={classes}
    >
      <Content icon={icon} isLoading={isLoading}>
        {children}
      </Content>
    </button>
  );
}

/** A link styled as a button (navigation, not an action). */
export function LinkButton(props: { href: string; children: ReactNode; variant?: Variant; size?: Size; icon?: Icon; className?: string }) {
  return (
    <Link href={props.href} className={buttonClasses(props.variant ?? "secondary", props.size ?? "md", props.className)}>
      <Content icon={props.icon}>{props.children}</Content>
    </Link>
  );
}
