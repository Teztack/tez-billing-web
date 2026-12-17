import { forwardRef, useId, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
  A controlled, labelled input (shadcn style). The label can be visually hidden
  (`isLabelHidden`) where the layout makes the meaning obvious, but it is always
  there for screen readers. `icon` sits inside the box on the left (decorative).
*/

export interface TextInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  type?: "text" | "tel" | "number" | "password" | "search";
  inputMode?: "text" | "numeric" | "decimal" | "tel" | "search";
  placeholder?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
  isLabelHidden?: boolean;
  isRequired?: boolean;
  className?: string;
}

export const inputClass =
  "min-h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-fg shadow-sm placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

function Label({ htmlFor, text, isHidden, isRequired }: { htmlFor: string; text: string; isHidden?: boolean; isRequired?: boolean }) {
  return (
    <label htmlFor={htmlFor} className={isHidden ? "sr-only" : "text-xs font-medium text-muted"}>
      {text}
      {isRequired ? <span aria-hidden="true">*</span> : null}
    </label>
  );
}

function Note({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  const text = error ?? hint;
  if (!text) return null;
  return (
    <p id={id} className={error ? "text-xs text-danger" : "text-xs text-muted"}>
      {text}
    </p>
  );
}

function LeadingIcon({ icon }: { icon?: ReactNode }) {
  if (!icon) return null;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted [&_svg]:size-4">
      {icon}
    </span>
  );
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(props, ref) {
  const id = useId();
  const noteId = `${id}-note`;
  const hasNote = Boolean(props.error ?? props.hint);
  return (
    <div className={cn("flex flex-col gap-1.5", props.className)}>
      <Label htmlFor={id} text={props.label} isHidden={props.isLabelHidden} isRequired={props.isRequired} />
      <div className="relative">
        <LeadingIcon icon={props.icon} />
        <input
          ref={ref}
          id={id}
          type={props.type ?? "text"}
          inputMode={props.inputMode}
          value={props.value}
          placeholder={props.placeholder}
          required={props.isRequired}
          onChange={(event) => props.onChange(event.target.value)}
          onKeyDown={props.onKeyDown}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={hasNote ? noteId : undefined}
          className={cn(inputClass, props.icon && "pl-9", props.error && "border-danger")}
        />
      </div>
      <Note id={noteId} error={props.error} hint={props.hint} />
    </div>
  );
});
