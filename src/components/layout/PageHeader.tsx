import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { ChevronRightIcon } from "@/assets/icons";

/*
  The top of every staff page: breadcrumb, title, one line of description, and
  the page's main actions on the right (e.g. "Hold bill" and "Save & print").
*/

export interface Crumb {
  label: string;
  href?: string;
}

export interface PageHeaderProps {
  title: string;
  description?: string;
  crumbs?: Crumb[];
  actions?: ReactNode;
  titleId?: string;
}

function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-1">
      <ol className="flex items-center gap-1 text-xs text-muted">
        {crumbs.map((c, i) => (
          <Fragment key={c.label}>
            {i > 0 ? (
              <li aria-hidden="true" className="[&_svg]:size-3">
                <ChevronRightIcon />
              </li>
            ) : null}
            <li>
              {c.href ? (
                <Link href={c.href as never} className="hover:text-fg">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-fg">
                  {c.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ title, description, crumbs, actions, titleId }: PageHeaderProps) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {crumbs && crumbs.length > 0 ? <Breadcrumb crumbs={crumbs} /> : null}
        <h1 id={titleId} className="text-xl font-semibold tracking-tight text-fg">
          {title}
        </h1>
        {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="no-print flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
