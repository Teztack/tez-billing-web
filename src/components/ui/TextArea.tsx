import { useId } from "react";
import { cx } from "./cx";
import { CONTROL, describedBy, FieldFrame } from "./Field";

const DEFAULT_ROWS = 4;

/**
 * A labelled multi-line input (same rules as Field: a real label, errors linked by aria-describedby).
 * Uncontrolled with `name` inside a plain form, or controlled with `value` + `onChange`.
 */
export function TextArea(props: {
  label: string;
  name?: string;
  value?: string;
  onChange?: (value: string) => void;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  hint?: string;
  error?: string;
  isRequired?: boolean;
  className?: string;
}) {
  const id = useId();
  const { onChange } = props;
  return (
    <div className={props.className}>
      <FieldFrame id={id} label={props.label} hint={props.hint} error={props.error}>
        <textarea
          id={id}
          name={props.name}
          value={props.value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          rows={props.rows ?? DEFAULT_ROWS}
          maxLength={props.maxLength}
          placeholder={props.placeholder}
          required={props.isRequired}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={describedBy(id, props.hint, props.error)}
          className={cx(CONTROL, "resize-y py-2.5 leading-relaxed")}
        />
      </FieldFrame>
    </div>
  );
}
