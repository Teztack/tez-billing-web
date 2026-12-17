import { cn } from "@/lib/cn";

/*
  Teztack's logo: the slanted "T" mark, redrawn as SVG from the brand artwork
  (replace with the official file when available). It uses currentColor, so it
  is black, white or brand blue wherever it sits.
*/

const MARK_PATHS = ["M603 566 L1563 561 L1420 784 L459 790 Z", "M1075 787 L1134 786 L1117 1167 L789 1447 L808 1016 Z"];

export function TezMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="459 561 1104 886"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      fill="currentColor"
    >
      {title ? <title>{title}</title> : null}
      {MARK_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** The mark and the "teztack" wordmark side by side. */
export function TeztackLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <TezMark className="h-[0.9em] w-auto" />
      <span>teztack</span>
    </span>
  );
}

/** "Powered by Teztack" for store pages: small, quiet, links to the platform. */
export function PoweredByTeztack({ href }: { href?: string }) {
  const content = (
    <>
      Powered by <TeztackLogo className="text-fg" />
    </>
  );
  return (
    <p className="no-print flex items-center justify-center gap-1.5 text-xs text-muted">
      {href ? (
        <a href={href} className="inline-flex items-center gap-1.5 hover:text-fg">
          {content}
        </a>
      ) : (
        content
      )}
    </p>
  );
}
