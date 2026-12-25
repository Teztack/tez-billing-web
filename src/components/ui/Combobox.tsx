"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, PlusIcon } from "@/assets/icons";
import { cx } from "./cx";
import { CONTROL, describedBy, FieldFrame } from "./Field";

/*
  A searchable dropdown: type to narrow the list, pick with a click or the arrows and Enter. With `onCreate` the
  last row offers "Add “…”" for what was typed (a new supplier, a new category) so nobody leaves the form.
  Follows the ARIA combobox pattern (input + listbox).

    <Combobox label="Supplier" value={supplierId} onChange={setSupplierId}
      options={suppliers.map((s) => ({ value: s.id, label: s.name, hint: s.gstin }))}
      onCreate={(name) => openNewSupplier(name)} createLabel="Add supplier" />
*/

export interface ComboOption {
  value: string;
  label: string;
  /** A quieter second line (GSTIN, phone). */
  hint?: string;
}

export interface ComboboxProps {
  label: string;
  value: string;
  options: ComboOption[];
  onChange: (value: string) => void;
  /** Offer "Add …" for the typed text. */
  onCreate?: (text: string) => void;
  createLabel?: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  isRequired?: boolean;
  isLabelHidden?: boolean;
  className?: string;
}

const MAX_SHOWN = 50;
const CREATE = "__create__";

const matches = (option: ComboOption, text: string) => {
  const q = text.trim().toLowerCase();
  return !q || option.label.toLowerCase().includes(q) || Boolean(option.hint?.toLowerCase().includes(q));
};

function useRows(options: ComboOption[], text: string, canCreate: boolean) {
  return useMemo(() => {
    const shown = options.filter((o) => matches(o, text)).slice(0, MAX_SHOWN);
    const isExact = shown.some((o) => o.label.toLowerCase() === text.trim().toLowerCase());
    return canCreate && text.trim() && !isExact ? [...shown, { value: CREATE, label: text.trim() }] : shown;
  }, [options, text, canCreate]);
}

interface RowProps {
  id: string;
  option: ComboOption;
  isActive: boolean;
  isSelected: boolean;
  createLabel: string;
  onPick: () => void;
}

function Row({ id, option, isActive, isSelected, createLabel, onPick }: RowProps) {
  const isCreate = option.value === CREATE;
  return (
    <li
      id={id}
      role="option"
      aria-selected={isSelected}
      onMouseDown={(event) => {
        event.preventDefault();
        onPick();
      }}
      className={cx(
        "flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm",
        isActive ? "bg-surface-sunken" : "",
        isCreate && "font-medium",
      )}
    >
      {isCreate ? <PlusIcon aria-hidden className="size-4 text-muted" /> : <Check aria-hidden className={cx("size-4", isSelected ? "text-fg" : "invisible")} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-fg">{isCreate ? `${createLabel} “${option.label}”` : option.label}</span>
        {option.hint ? <span className="block truncate text-xs text-subtle">{option.hint}</span> : null}
      </span>
    </li>
  );
}

/** Open state, the highlighted row, and the keys: arrows move, Enter picks, Escape closes (not the dialog). */
function useCombo(props: ComboboxProps) {
  const [text, setText] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const isOpen = text !== null;
  const rows = useRows(props.options, text ?? "", Boolean(props.onCreate));

  function pick(option: ComboOption | undefined) {
    if (!option) return;
    if (option.value === CREATE) props.onCreate?.(option.label);
    else props.onChange(option.value);
    setText(null);
  }

  const keys: Record<string, (event: KeyboardEvent<HTMLInputElement>) => void> = {
    ArrowDown: () => move(1),
    ArrowUp: () => move(-1),
    Enter: () => isOpen && pick(rows[active]),
    Escape: (event) => {
      if (!isOpen) return;
      event.stopPropagation();
      setText(null);
    },
  };
  function move(step: number) {
    if (!isOpen) setText("");
    setActive((a) => (rows.length === 0 ? 0 : (a + step + rows.length) % rows.length));
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const run = keys[event.key];
    // Enter and Escape belong to the list only while it is open (Escape then closes the dialog around it)
    if (!run || (!isOpen && (event.key === "Enter" || event.key === "Escape"))) return;
    event.preventDefault();
    run(event);
  }
  const type = (value: string) => {
    setText(value);
    setActive(0);
  };
  return { text, setText, type, active, isOpen, rows, pick, onKeyDown };
}

function ListBox({
  id,
  label,
  rows,
  active,
  value,
  createLabel,
  onPick,
}: {
  id: string;
  label: string;
  rows: ComboOption[];
  active: number;
  value: string;
  createLabel: string;
  onPick: (o: ComboOption) => void;
}) {
  return (
    <motion.ul
      id={id}
      role="listbox"
      aria-label={label}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12, ease: "easeOut" }}
      className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-card border border-line bg-surface-raised p-1 shadow-pop"
    >
      {rows.length === 0 ? <li className="px-2.5 py-2 text-sm text-muted">Nothing matches</li> : null}
      {rows.map((option, i) => (
        <Row
          key={option.value}
          id={`${id}-${i}`}
          option={option}
          isActive={i === active}
          isSelected={option.value === value}
          createLabel={createLabel}
          onPick={() => onPick(option)}
        />
      ))}
    </motion.ul>
  );
}

export function Combobox(props: ComboboxProps) {
  const id = useId();
  const listId = `${id}-list`;
  const combo = useCombo(props);
  const selected = props.options.find((o) => o.value === props.value);
  return (
    <div className={props.className}>
      <FieldFrame id={id} label={props.label} hint={props.hint} error={props.error} isLabelHidden={props.isLabelHidden}>
        <div className="relative">
          <input
            id={id}
            role="combobox"
            aria-expanded={combo.isOpen}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={combo.isOpen && combo.rows[combo.active] ? `${listId}-${combo.active}` : undefined}
            aria-invalid={props.error ? true : undefined}
            aria-describedby={describedBy(id, props.hint, props.error)}
            required={props.isRequired}
            autoComplete="off"
            value={combo.text ?? selected?.label ?? ""}
            placeholder={props.placeholder ?? "Type to search…"}
            onChange={(event) => combo.type(event.target.value)}
            onClick={() => combo.isOpen || combo.setText("")}
            onBlur={() => combo.setText(null)}
            onKeyDown={combo.onKeyDown}
            className={cx(CONTROL, "min-h-11 pr-9")}
          />
          <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
          <AnimatePresence>
            {combo.isOpen ? (
              <ListBox
                id={listId}
                label={props.label}
                rows={combo.rows}
                active={combo.active}
                value={props.value}
                createLabel={props.createLabel ?? "Add"}
                onPick={combo.pick}
              />
            ) : null}
          </AnimatePresence>
        </div>
      </FieldFrame>
    </div>
  );
}
