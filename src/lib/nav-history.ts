/*
  The pages visited in this tab (pathname + query, newest last), so "Back" can return to the page someone actually
  came from — with its filters and page — not a fixed parent. Kept in sessionStorage: per tab, gone when it
  closes; when storage is blocked, Back simply uses its fixed link.
*/

const KEY = "tz-nav-history";
const MAX = 20;

export function readHistory(): string[] {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((u): u is string => typeof u === "string") : [];
  } catch {
    return [];
  }
}

/** Records a visit. The same page again (a filter change) replaces its entry rather than stacking. */
export function recordVisit(url: string) {
  const path = url.split("?")[0];
  const all = readHistory();
  const last = all.at(-1);
  const next = last?.split("?")[0] === path ? [...all.slice(0, -1), url] : [...all, url];
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(next.slice(-MAX)));
  } catch {
    // Storage blocked: Back falls back to its fixed link
  }
}

/** Where Back should go from `current`: the page visited before it, or null. */
export function previousOf(history: readonly string[], current: string): string | null {
  const path = current.split("?")[0];
  for (let i = history.length - 1; i >= 0; i--) {
    const url = history[i];
    if (url && url.split("?")[0] !== path) return url;
  }
  return null;
}
