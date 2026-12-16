"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Button, Card, EmptyState, ErrorState, Field, Spinner, TextArea } from "@/components/ui";
import { useAnnouncements, useOpenTicket, useTickets } from "@/hooks/use-support";
import { ApiError } from "@/lib/api-client";
import { formText as text } from "@/lib/form";
import { formatDate } from "@/lib/format";

/*
  Help for a signed-in member: news from the hub, their tickets (owners and admins see the company's), and a form to
  open a new one. The hub's support team answers; answers appear on the ticket and by email.
*/

function Announcements({ slug }: { slug: string }) {
  const { data } = useAnnouncements(slug);
  if (!data?.length) return null;
  return (
    <section aria-labelledby="news-heading" className="flex flex-col gap-2">
      <h2 id="news-heading" className="text-lg font-semibold text-fg">
        News
      </h2>
      {data.map((a) => (
        <Card key={a.id}>
          <p className="font-medium text-fg">
            {a.level === "info" ? "" : `${a.level === "critical" ? "Important" : "Notice"}: `}
            {a.title}
          </p>
          <p className="text-sm text-muted">{formatDate(a.publishedAt)}</p>
          <p className="mt-1 whitespace-pre-line text-fg">{a.body}</p>
        </Card>
      ))}
    </section>
  );
}

function NewTicket({ slug }: { slug: string }) {
  const open = useOpenTicket(slug);
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    open.mutate({ subject: text(data, "subject"), body: text(data, "body") }, { onSuccess: () => form.reset() });
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3" aria-labelledby="new-ticket-heading">
      <h2 id="new-ticket-heading" className="text-lg font-semibold text-fg">
        Ask for help
      </h2>
      <Field label="Subject" name="subject" isRequired />
      <TextArea label="What happened?" name="body" maxLength={10_000} isRequired />
      {open.error ? <ErrorState message={open.error.message} requestId={open.error instanceof ApiError ? open.error.requestId : undefined} /> : null}
      {open.isSuccess ? <p role="status">Sent. We&apos;ll answer here and by email.</p> : null}
      <Button type="submit" isDisabled={open.isPending}>
        {open.isPending ? "Sending…" : "Send"}
      </Button>
    </form>
  );
}

export function SupportCenter({ slug }: { slug: string }) {
  const { data, error, isPending } = useTickets(slug);
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold text-fg">Help</h1>
      <Announcements slug={slug} />
      <section aria-labelledby="tickets-heading" className="flex flex-col gap-2">
        <h2 id="tickets-heading" className="text-lg font-semibold text-fg">
          Your tickets
        </h2>
        {isPending ? <Spinner label="Loading tickets" /> : null}
        {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
        {data?.length === 0 ? <EmptyState title="No tickets yet" /> : null}
        {data?.length ? (
          <ul className="flex flex-col gap-2">
            {data.map((t) => (
              <Card as="li" key={t.id}>
                <Link href={`/support/${t.id}`} className="font-medium text-fg underline">
                  {t.subject}
                </Link>
                <p className="text-sm text-muted">
                  {t.status} · updated {formatDate(t.updatedAt)}
                </p>
              </Card>
            ))}
          </ul>
        ) : null}
      </section>
      <NewTicket slug={slug} />
    </div>
  );
}
