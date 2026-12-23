import { forwardRef, useId, type KeyboardEvent } from "react";
import type { Icon } from "@/assets/icons";
import { cx } from "./cx";
import { CONTROL, describedBy, FieldFrame } from "./Field";

/*
  A controlled, labelled input (Field is the uncontrolled one for plain forms). The label can be visually
  hidden (`isLabelHidden`) where the layout makes the meaning obvious (a scan box), but it is always there for
  screen readers. `icon` sits inside the box on the left (decorative).
*/

export interface TextInputProps {
  label: string;
  /** A fixed id, for a shortcut that jumps to this field (otherwise one is generated). */
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  type?: "text" | "tel" | "number" | "password" | "search" | "email" | "url" | "date";
  inputMode?: "text" | "numeric" | "decimal" | "tel" | "search" | "email" | "url";
  autoComplete?: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  icon?: Icon;
  isLabelHidden?: boolean;
  isRequired?: boolean;
  className?: string;
}

/** The look of a bare control, for the rare native input/select a screen wires itself (filters, qty pickers). */
export const inputClass = cx(CONTROL, "min-h-10");

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(props, ref) {
  const generated = useId();
  const id = props.id ?? generated;
  const IconComponent = props.icon;
  return (
    <div className={props.className}>
      <FieldFrame id={id} label={props.label} hint={props.hint} error={props.error} isLabelHidden={props.isLabelHidden}>
        <div className="relative">
          {IconComponent ? <IconComponent aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" /> : null}
          <input
            ref={ref}
            id={id}
            type={props.type ?? "text"}
            inputMode={props.inputMode}
            autoComplete={props.autoComplete}
            value={props.value}
            placeholder={props.placeholder}
            required={props.isRequired}
            onChange={(event) => props.onChange(event.target.value)}
            onKeyDown={props.onKeyDown}
            aria-invalid={props.error ? true : undefined}
            aria-describedby={describedBy(id, props.hint, props.error)}
            className={cx(inputClass, IconComponent && "pl-9")}
          />
        </div>
      </FieldFrame>
    </div>
  );
});
