"use client";

import { useId, type ReactNode } from "react";

/* A labelled checkbox with an optional hint under the label; the whole row is the click target. */
export function Checkbox({
  label,
  hint,
  isChecked,
  isDisabled,
  onChange,
}: {
  label: ReactNode;
  hint?: string;
  isChecked: boolean;
  isDisabled?: boolean;
  onChange: (isChecked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        checked={isChecked}
        disabled={isDisabled}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary"
      />
      <div className="flex flex-col gap-0.5">
        <label htmlFor={id} className="cursor-pointer text-sm font-medium text-fg">
          {label}
        </label>
        {hint ? (
          <p id={`${id}-hint`} className="text-xs text-subtle">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}
