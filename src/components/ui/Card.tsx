import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
  A white panel for grouped content (shadcn card). `as` keeps the right semantics
  (article, li, section). With `title`, it gets a header row; `actions` sit on the right.
*/

export interface CardProps {
  children: ReactNode;
  as?: "div" | "article" | "li" | "section";
  title?: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function Card({ children, as: Tag = "div", title, description, actions, className }: CardProps) {
  return (
    <Tag className={cn("rounded-card border border-line bg-surface p-5 shadow-sm", className)}>
      {title ? (
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-fg">{title}</h2>
            {description ? <p className="mt-0.5 text-xs text-muted">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      {children}
    </Tag>
  );
}
