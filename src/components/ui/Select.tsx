"use client";

import { useId, type ReactNode } from "react";
import { ChevronDown } from "@/assets/icons";
import { cx } from "./cx";
import { CONTROL, FieldFrame } from "./Field";

/** A labelled native <select> (keyboard and screen readers work everywhere). Pass <option>s as children. */
export function Select(props: {
  label: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  isRequired?: boolean;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  const { onChange } = props;
  return (
    <div className={props.className}>
      <FieldFrame id={id} label={props.label} hint={props.hint}>
        <div className="relative">
          <select
            id={id}
            name={props.name}
            value={props.value}
            defaultValue={props.defaultValue}
            required={props.isRequired}
            onChange={onChange ? (e) => onChange(e.target.value) : undefined}
            className={cx(CONTROL, "min-h-11 cursor-pointer appearance-none pr-9")}
          >
            {props.children}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
        </div>
      </FieldFrame>
    </div>
  );
}
