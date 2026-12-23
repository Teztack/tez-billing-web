"use client";

import { ChevronLeft, ChevronRight } from "@/assets/icons";
import { cx } from "./cx";

/*
  Paging under a table: "21–40 of 312", previous/next and the page numbers around the current one (1 … 4 5 6 … 16).
  The page lives in the URL (the screen passes `onPage` that sets ?page=), so a page can be shared.

    <Pagination label="Bills" info={data.page} onPage={(p) => url.set({ page: String(p) })} />
*/

export interface PageInfo {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

const AROUND = 1;
const GAP = "gap";

/** The page numbers to show: the first, the last, and one either side of the current, with gaps between. */
export function pageNumbers(page: number, totalPages: number): Array<number | typeof GAP> {
  const keep = new Set([1, totalPages]);
  for (let p = page - AROUND; p <= page + AROUND; p++) if (p >= 1 && p <= totalPages) keep.add(p);
  const sorted = [...keep].sort((a, b) => a - b);
  const out: Array<number | typeof GAP> = [];
  for (const [i, p] of sorted.entries()) {
    const prev = sorted[i - 1];
    if (prev !== undefined && p - prev > 1) out.push(p - prev === 2 ? p - 1 : GAP);
    out.push(p);
  }
  return out;
}

const STEP = "grid min-h-9 min-w-9 place-items-center rounded-control px-2 text-sm font-medium tabular-nums transition-colors duration-150";

export function Pagination({ label, info, onPage }: { label: string; info: PageInfo; onPage: (page: number) => void }) {
  if (info.totalCount === 0) return null;
  const first = (info.page - 1) * info.pageSize + 1;
  const last = Math.min(info.page * info.pageSize, info.totalCount);
  return (
    <nav aria-label={`${label} pages`} className="no-print flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-muted tabular-nums">
        {first.toLocaleString("en-IN")}–{last.toLocaleString("en-IN")} of {info.totalCount.toLocaleString("en-IN")}
      </p>
      {info.totalPages > 1 ? (
        <ul className="flex items-center gap-1">
          <li>
            <button
              type="button"
              aria-label="Previous page"
              disabled={info.page <= 1}
              onClick={() => onPage(info.page - 1)}
              className={cx(STEP, "text-muted hover:bg-surface-sunken hover:text-fg disabled:pointer-events-none disabled:opacity-40")}
            >
              <ChevronLeft aria-hidden className="size-4" />
            </button>
          </li>
          {pageNumbers(info.page, info.totalPages).map((p, i) =>
            p === GAP ? (
              <li key={`gap-${i}`} aria-hidden className="px-1 text-sm text-subtle">
                …
              </li>
            ) : (
              <li key={p}>
                <button
                  type="button"
                  aria-label={`Page ${p}`}
                  aria-current={p === info.page ? "page" : undefined}
                  onClick={() => onPage(p)}
                  className={cx(STEP, p === info.page ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-sunken hover:text-fg")}
                >
                  {p}
                </button>
              </li>
            ),
          )}
          <li>
            <button
              type="button"
              aria-label="Next page"
              disabled={info.page >= info.totalPages}
              onClick={() => onPage(info.page + 1)}
              className={cx(STEP, "text-muted hover:bg-surface-sunken hover:text-fg disabled:pointer-events-none disabled:opacity-40")}
            >
              <ChevronRight aria-hidden className="size-4" />
            </button>
          </li>
        </ul>
      ) : null}
    </nav>
  );
}
