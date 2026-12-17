"use client";

import type { FormEvent } from "react";
import { Send } from "@/assets/icons";
import { MessageThread } from "@/components/conversation/MessageThread";
import { Button, Card, ErrorState, PageHeader, Spinner, StatusBadge, TextArea } from "@/components/ui";
import { useAddMessage, useTicket } from "@/hooks/use-support";
import { ApiError } from "@/lib/api-client";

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
    <article aria-labelledby="ticket-heading" className="max-w-3xl">
      <PageHeader
        id="ticket-heading"
        title={data.subject}
        back={{ href: "/support", label: "All tickets" }}
        description={<StatusBadge status={data.status} />}
      />
      <MessageThread messages={data.messages} />
      <Card className="mt-8">
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <TextArea label="Add to this ticket" name="body" maxLength={10_000} placeholder="Write a reply" isRequired />
          {add.error ? <ErrorState message={add.error.message} requestId={add.error instanceof ApiError ? add.error.requestId : undefined} /> : null}
          <div className="flex justify-end">
            <Button type="submit" icon={Send} isLoading={add.isPending}>
              {add.isPending ? "Sending…" : "Send"}
            </Button>
          </div>
        </form>
      </Card>
    </article>
  );
}
