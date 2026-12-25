"use client";

import { useCallback, useEffect, useState } from "react";

/*
  A form default that remembers the last value used on this computer (the last supplier, payment mode, category),
  so the next entry starts where the last one ended. A convenience only: kept in localStorage, and when storage is
  blocked the form simply starts from `initial`.

    const [mode, setMode] = useRemembered("expense.mode", "cash");
*/

const PREFIX = "tz-last:";

function read<T>(key: string): T | undefined {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? undefined : (JSON.parse(raw) as T);
  } catch {
    return undefined;
  }
}

export function remember<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage blocked: nothing is remembered
  }
}

/** The remembered value (read after mount, so server and first render agree) and a setter that remembers. */
export function useRemembered<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    const stored = read<T>(key);
    if (stored !== undefined) setValue(stored);
  }, [key]);
  const set = useCallback(
    (next: T) => {
      setValue(next);
      remember(key, next);
    },
    [key],
  );
  return [value, set] as const;
}

/** The last value remembered under a key (for building a form's starting values), or the fallback. */
export const lastUsed = <T>(key: string, fallback: T): T => (typeof window === "undefined" ? fallback : (read<T>(key) ?? fallback));
