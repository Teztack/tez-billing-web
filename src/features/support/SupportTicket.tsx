"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Button, Card, ErrorState, Spinner, TextArea } from "@/components/ui";
import { useAddMessage, useTicket } from "@/hooks/use-support";
import { ApiError } from "@/lib/api-client";
import { formatDate } from "@/lib/format";

/* One ticket: the conversation with the hub's support team, and a box to add to it. */

export function SupportTicket({ slug, id }: { slug: string; id: string }) {
  const { data, error, isPending } = useTicket(slug, id);
  const add = useAddMessage(slug, id);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form).get("body");
    add.mutate(typeof body === "string" ? body.trim() : "", { onSuccess: () => form.reset() });
  }

  if (isPending) return <Spinner label="Loading the ticket" />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  return (
    <article className="flex flex-col gap-4" aria-labelledby="ticket-heading">
      <Link href="/support" className="text-sm text-fg underline">
        All tickets
      </Link>
      <h1 id="ticket-heading" className="text-2xl font-semibold text-fg">
        {data.subject}
      </h1>
      <p className="text-sm text-muted">Status: {data.status}</p>
      <ol className="flex flex-col gap-2">
        {data.messages.map((m) => (
          <Card as="li" key={m.id}>
            <p className="text-sm text-muted">
              {m.isFromSupport ? `${m.authorName} (support)` : m.authorName} · {formatDate(m.createdAt)}
            </p>
            <p className="mt-1 whitespace-pre-line text-fg">{m.body}</p>
          </Card>
        ))}
      </ol>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <TextArea label="Add to this ticket" name="body" maxLength={10_000} isRequired />
        {add.error ? <ErrorState message={add.error.message} requestId={add.error instanceof ApiError ? add.error.requestId : undefined} /> : null}
        <Button type="submit" isDisabled={add.isPending}>
          {add.isPending ? "Sending…" : "Send"}
        </Button>
      </form>
    </article>
  );
}
