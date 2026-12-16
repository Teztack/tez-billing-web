import Link from "next/link";
import type { Paged, Project } from "@/api/types";
import { Card, EmptyState } from "@/components/ui";
import { formatMoney } from "@/lib/format";

/* Public projects of the site, rendered on the server (fast first paint, indexable). */

export function ProjectList({ result }: { result: Paged<Project> }) {
  if (result.data.length === 0) return <EmptyState title="No public projects yet" />;
  return (
    <section aria-labelledby="projects-heading">
      <h1 id="projects-heading" className="mb-4 text-2xl font-semibold text-fg">
        Projects
      </h1>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {result.data.map((p) => (
          <Card as="li" key={p.id}>
            <h2 className="text-lg font-medium">
              <Link href={`/projects/${p.id}` as never} className="text-fg underline-offset-4 hover:underline">
                {p.name}
              </Link>
            </h2>
            <p className="mt-2 line-clamp-2 text-muted">{p.description}</p>
            <p className="mt-3 text-sm text-fg">Budget {formatMoney(p.budgetMinor, p.currency)}</p>
          </Card>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">
        {result.page.totalCount} project{result.page.totalCount === 1 ? "" : "s"}
      </p>
    </section>
  );
}
