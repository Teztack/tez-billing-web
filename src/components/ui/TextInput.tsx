import { forwardRef, useId, type KeyboardEvent } from "react";

/*
  A controlled, labelled input for forms and the counter. The label can be
  visually hidden (`isLabelHidden`) where the layout makes the meaning obvious,
  but it is always there for screen readers.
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
  isLabelHidden?: boolean;
  isRequired?: boolean;
  className?: string;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(props, ref) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = props.error ?? props.hint;
  return (
    <div className={["flex flex-col gap-1", props.className].filter(Boolean).join(" ")}>
      <label htmlFor={id} className={props.isLabelHidden ? "sr-only" : "text-sm font-medium text-fg"}>
        {props.label}
      </label>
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
        aria-describedby={note ? noteId : undefined}
        className="min-h-11 rounded-card border border-line bg-surface px-3 text-fg focus-visible:outline-2 focus-visible:outline-accent"
      />
      {note ? (
        <p id={noteId} className={props.error ? "text-sm text-danger" : "text-sm text-muted"}>
          {note}
        </p>
      ) : null}
    </div>
  );
});
