import { useId, type ReactNode } from "react";
import type { Icon } from "@/assets/icons";
import { cx } from "./cx";

/* Shared look of every form control (Field, TextArea, Select). */
export const CONTROL =
  "w-full rounded-control border border-line-strong bg-surface-raised px-3 text-sm text-fg shadow-card transition-[border-color,box-shadow] duration-150 placeholder:text-subtle hover:border-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-accent-soft aria-invalid:border-danger";

export const describedBy = (id: string, hint?: string, error?: string): string | undefined => {
  if (error) return `${id}-error`;
  return hint ? `${id}-hint` : undefined;
};

/** Label, then the control, then a hint or the error; ids link them for screen readers. */
export function FieldFrame(props: { id: string; label: string; hint?: string; error?: string; isLabelHidden?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={props.id} className={props.isLabelHidden ? "sr-only" : "text-sm font-medium text-fg"}>
        {props.label}
      </label>
      {props.children}
      {props.hint && !props.error ? (
        <p id={`${props.id}-hint`} className="text-xs text-subtle">
          {props.hint}
        </p>
      ) : null}
      {props.error ? (
        <p id={`${props.id}-error`} className="text-xs font-medium text-danger">
          {props.error}
        </p>
      ) : null}
    </div>
  );
}

/** A labelled input with its error linked by aria-describedby (never a placeholder-only label). */
export function Field(props: {
  label: string;
  name: string;
  type?: "text" | "email" | "password" | "search" | "url";
  autoComplete?: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  isRequired?: boolean;
  /** The starting value (Field is uncontrolled: the form reads it by `name`). */
  defaultValue?: string;
  /** A Lucide icon inside the input, on the left (decorative). */
  icon?: Icon;
}) {
  const id = useId();
  const IconComponent = props.icon;
  return (
    <FieldFrame id={id} label={props.label} hint={props.hint} error={props.error}>
      <div className="relative">
        {IconComponent ? <IconComponent aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" /> : null}
        <input
          id={id}
          name={props.name}
          type={props.type ?? "text"}
          autoComplete={props.autoComplete}
          placeholder={props.placeholder}
          defaultValue={props.defaultValue}
          required={props.isRequired}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={describedBy(id, props.hint, props.error)}
          className={cx(CONTROL, "min-h-11", IconComponent && "pl-9")}
        />
      </div>
    </FieldFrame>
  );
}
