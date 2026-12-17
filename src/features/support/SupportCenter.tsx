"use client";

import type { FormEvent } from "react";
import { Info, LifeBuoy, OctagonAlert, Send, TriangleAlert } from "@/assets/icons";
import {
  Button,
  Card,
  cx,
  EmptyState,
  ErrorState,
  Field,
  List,
  ListRow,
  PageHeader,
  SectionHeader,
  Spinner,
  StatusBadge,
  SuccessNotice,
  TextArea,
} from "@/components/ui";
import { useAnnouncements, useOpenTicket, useTickets } from "@/hooks/use-support";
import { ApiError } from "@/lib/api-client";
import { formText as text } from "@/lib/form";
import { formatDate } from "@/lib/format";

/*
  Help for a signed-in member: news from the hub, their tickets (owners and admins see the company's), and a form to
  open a new one. The hub's support team answers; answers appear on the ticket and by email.
*/

const LEVELS = {
  info: { icon: Info, prefix: "", look: "border-line bg-surface-raised text-accent" },
  warning: { icon: TriangleAlert, prefix: "Notice: ", look: "border-warning/30 bg-warning-soft text-warning" },
  critical: { icon: OctagonAlert, prefix: "Important: ", look: "border-danger/30 bg-danger-soft text-danger" },
} as const;

function Announcements({ slug }: { slug: string }) {
  const { data } = useAnnouncements(slug);
  if (!data?.length) return null;
  return (
    <section aria-labelledby="news-heading">
      <SectionHeader id="news-heading" title="News" />
      <div className="flex flex-col gap-3">
        {data.map((a) => {
          const level = LEVELS[a.level];
          return (
            <div key={a.id} className={cx("flex gap-3 rounded-card border p-4", level.look)}>
              <level.icon aria-hidden className="mt-0.5 size-4" />
              <div className="min-w-0">
                <p className="font-medium text-fg">
                  {level.prefix}
                  {a.title}
                </p>
                <p className="text-xs text-subtle">{formatDate(a.publishedAt)}</p>
                <p className="mt-2 text-sm whitespace-pre-line text-fg">{a.body}</p>
              </div>
            </div>
          );
        })}
      </div>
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
    <Card as="section" className="lg:sticky lg:top-24">
      <form onSubmit={onSubmit} className="flex flex-col gap-4" aria-labelledby="new-ticket-heading">
        <SectionHeader id="new-ticket-heading" title="Ask for help" description="We answer here and by email." />
        <Field label="Subject" name="subject" placeholder="In a few words" isRequired />
        <TextArea
          label="What happened?"
          name="body"
          maxLength={10_000}
          rows={5}
          placeholder="What you did, what you expected, what happened instead"
          isRequired
        />
        {open.error ? <ErrorState message={open.error.message} requestId={open.error instanceof ApiError ? open.error.requestId : undefined} /> : null}
        {open.isSuccess ? <SuccessNotice>Sent. We&apos;ll answer here and by email.</SuccessNotice> : null}
        <Button type="submit" icon={Send} isLoading={open.isPending}>
          {open.isPending ? "Sending…" : "Send"}
        </Button>
      </form>
    </Card>
  );
}

function Tickets({ slug }: { slug: string }) {
  const { data, error, isPending } = useTickets(slug);
  return (
    <section aria-labelledby="tickets-heading">
      <SectionHeader id="tickets-heading" title="Your tickets" />
      {isPending ? <Spinner label="Loading tickets" /> : null}
      {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
      {data?.length === 0 ? (
        <EmptyState title="No tickets yet" icon={LifeBuoy}>
          Questions you send appear here, with our answers.
        </EmptyState>
      ) : null}
      {data?.length ? (
        <List>
          {data.map((t) => (
            <ListRow
              key={t.id}
              href={`/support/${t.id}`}
              title={t.subject}
              icon={LifeBuoy}
              meta={`Updated ${formatDate(t.updatedAt)}`}
              trailing={<StatusBadge status={t.status} />}
            />
          ))}
        </List>
      ) : null}
    </section>
  );
}

export function SupportCenter({ slug }: { slug: string }) {
  return (
    <div>
      <PageHeader title="Help" description="News from our team, your questions and our answers." />
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-10">
          <Announcements slug={slug} />
          <Tickets slug={slug} />
        </div>
        <NewTicket slug={slug} />
      </div>
    </div>
  );
}
