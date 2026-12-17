import { cx } from "@/components/ui";

/* The brand mark (the Teztack "T"; replace the path with your product's mark) and the wordmark next to it. */

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="440 540 1140 920" aria-hidden className={cx("text-brand", className)} fill="currentColor">
      <path d="M459 790 603 566l960-5-143 223-286 2-17 380-328 281 19-431 267-229z" />
    </svg>
  );
}

export function Logo({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className="size-6" />
      <span className="text-[15px] font-semibold tracking-tight text-fg">{name}</span>
    </span>
  );
}
