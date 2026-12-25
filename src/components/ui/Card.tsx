import type { ReactNode } from "react";
import { cx } from "./cx";

const PADDING = { none: "", sm: "p-4", md: "p-5" } as const;

/*
  A raised surface for grouped content. `as` keeps the right semantics (article, li, section).
  `isInteractive` for a card that is one big link: put the link on the title with `after:absolute after:inset-0`,
  the card shows the hover. With `title` it gets a section heading (h2), a line of context and actions on the right.
*/
export function Card({
  children,
  as: Tag = "div",
  padding = "md",
  isInteractive,
  title,
  description,
  actions,
  className,
}: {
  children: ReactNode;
  as?: "div" | "article" | "li" | "section";
  padding?: keyof typeof PADDING;
  isInteractive?: boolean;
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <Tag
      className={cx(
        "tz-card rounded-card border border-line bg-surface-raised shadow-card",
        PADDING[padding],
        isInteractive && "relative transition-[border-color,box-shadow] duration-150 focus-within:border-line-strong hover:border-line-strong hover:shadow-pop",
        className,
      )}
    >
      {title ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-fg">{title}</h2>
            {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </Tag>
  );
}
