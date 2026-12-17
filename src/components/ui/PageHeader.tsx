import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "@/assets/icons";

/*
  The top of every page: an optional back link, the one h1, a line of context, and the page's actions on the right.
  Pass `id` when a section uses aria-labelledby to name itself after the heading.
*/
export function PageHeader({
  title,
  id,
  description,
  back,
  actions,
}: {
  title: ReactNode;
  id?: string;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <header className="no-print mb-8 flex flex-col gap-4">
      {back ? (
        <Link href={back.href} className="inline-flex w-fit items-center gap-1.5 rounded-control text-sm text-muted transition-colors hover:text-fg">
          <ArrowLeft aria-hidden className="size-4" />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 id={id} className="text-2xl font-semibold text-fg sm:text-3xl">
            {title}
          </h1>
          {description ? <div className="mt-1.5 text-sm text-muted">{description}</div> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-end gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

/** A section heading (h2) with optional context and actions. */
export function SectionHeader({ title, id, description, actions }: { title: ReactNode; id?: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 id={id} className="text-base font-semibold text-fg">
          {title}
        </h2>
        {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
    </div>
  );
}
