import Link from "next/link";
import type { Project } from "@/api/types";
import { formatDate, formatMoney } from "@/lib/format";

export function ProjectDetail({ project, timeZone }: { project: Project; timeZone?: string }) {
  return (
    <article className="max-w-2xl">
      <p>
        <Link href="/" className="text-fg underline">
          ← All projects
        </Link>
      </p>
      <h1 className="mt-4 text-3xl font-semibold text-fg">{project.name}</h1>
      <p className="mt-4 text-fg">{project.description}</p>
      <dl className="mt-6 grid grid-cols-2 gap-2 text-sm">
        <dt className="text-muted">Budget</dt>
        <dd className="text-fg">{formatMoney(project.budgetMinor, project.currency)}</dd>
        <dt className="text-muted">Started</dt>
        <dd className="text-fg">{formatDate(project.createdAt, "en", timeZone)}</dd>
      </dl>
    </article>
  );
}
