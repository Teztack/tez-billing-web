"use client";

import { Card, EmptyState, ErrorState, Spinner } from "@/components/ui";
import { useLiveUpdates } from "@/hooks/use-live-updates";
import { useMyProjects } from "@/hooks/use-my-projects";
import { ApiError } from "@/lib/api-client";

/* The signed-in member's projects. Loading, empty and error states are all handled. */
/* Kept current with live updates: a change made elsewhere (web or mobile) shows up here. */

export function MyProjects({ slug }: { slug: string }) {
  const { data, error, isPending } = useMyProjects(slug);
  useLiveUpdates(slug);
  if (isPending) return <Spinner label="Loading your projects" />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  return (
    <section aria-labelledby="mine-heading">
      <h1 id="mine-heading" className="mb-4 text-2xl font-semibold text-fg">
        My projects
      </h1>
      {data.length === 0 ? (
        <EmptyState title="You're not on any project yet">Ask an admin to add you.</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {data.map((p) => (
            <Card as="li" key={p.id}>
              <h2 className="font-medium text-fg">{p.name}</h2>
              <p className="text-sm text-muted">Role: {p.role}</p>
            </Card>
          ))}
        </ul>
      )}
    </section>
  );
}
