import type { ReactNode } from "react";

/** A raised surface for grouped content. `as` keeps the right semantics (article, li, section). */
export function Card({ children, as: Tag = "div" }: { children: ReactNode; as?: "div" | "article" | "li" | "section" }) {
  return <Tag className="rounded-card border border-line bg-surface-raised p-5">{children}</Tag>;
}
