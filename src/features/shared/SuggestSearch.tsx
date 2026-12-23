"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { SearchIcon } from "@/assets/icons";
import { TextInput, cx } from "@/components/ui";
import { safely, type Source, type Suggestion } from "./search-sources";

/*
  A list page's search box that suggests while you type: the first few matching records appear under it after a
  short pause, arrows move through them and Enter (or a click) opens one. Typing also filters the page's list as
  before (`onChange`), so Enter with nothing picked just keeps the filtered list.
*/

const DELAY_MS = 200;

export function useSuggestions(slug: string, source: Source, text: string) {
  const [found, setFound] = useState<Suggestion[]>([]);
  useEffect(() => {
    const q = text.trim();
    if (!q) return setFound([]);
    let isCurrent = true;
    const timer = setTimeout(() => {
      void safely(source)(slug, q).then((rows) => isCurrent && setFound(rows));
    }, DELAY_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [slug, source, text]);
  return found;
}

interface SuggestSearchProps {
  slug: string;
  source: Source;
  label: string;
  placeholder: string;
  value: string;
  onChange: (text: string) => void;
  className?: string;
}

export function SuggestSearch({ slug, source, label, placeholder, value, onChange, className }: SuggestSearchProps) {
  const router = useRouter();
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const found = useSuggestions(slug, source, value);
  const shown = isOpen ? found : [];

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (found.length === 0 ? -1 : (a + step + found.length) % found.length));
    } else if (event.key === "Enter" && shown[active]) {
      event.preventDefault();
      router.push(shown[active].href);
    } else if (event.key === "Escape" && shown.length > 0) {
      event.stopPropagation();
      setIsOpen(false);
    }
  }

  return (
    <div className={cx("relative", className)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setIsOpen(false)}>
      <TextInput
        label={label}
        isLabelHidden
        type="search"
        icon={SearchIcon}
        value={value}
        onChange={(next) => {
          onChange(next);
          setIsOpen(true);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
      />
      {shown.length > 0 ? (
        <ul
          id={listId}
          aria-label={`Suggestions for ${label.toLowerCase()}`}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-card border border-line bg-surface-raised p-1 shadow-pop"
        >
          {shown.map((s, i) => (
            <li key={s.id}>
              <a
                href={s.href}
                onClick={(event) => {
                  event.preventDefault();
                  router.push(s.href);
                }}
                className={cx("flex flex-col rounded-control px-3 py-2 text-sm hover:bg-surface-sunken", i === active && "bg-surface-sunken")}
              >
                <span className="font-medium text-fg">{s.label}</span>
                {s.hint ? <span className="text-xs text-muted">{s.hint}</span> : null}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
