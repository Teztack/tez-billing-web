import { useId } from "react";

const DEFAULT_ROWS = 4;

/** A labelled multi-line input (same rules as Field: a real label, errors linked by aria-describedby). */
export function TextArea(props: { label: string; name: string; rows?: number; maxLength?: number; error?: string; isRequired?: boolean }) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium text-fg">
        {props.label}
      </label>
      <textarea
        id={id}
        name={props.name}
        rows={props.rows ?? DEFAULT_ROWS}
        maxLength={props.maxLength}
        required={props.isRequired}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error ? errorId : undefined}
        className="rounded-card border border-line bg-surface px-3 py-2 text-fg focus-visible:outline-2 focus-visible:outline-accent"
      />
      {props.error ? (
        <p id={errorId} className="text-sm text-danger">
          {props.error}
        </p>
      ) : null}
    </div>
  );
}
