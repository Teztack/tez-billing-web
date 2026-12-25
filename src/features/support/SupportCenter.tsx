"use client";

import { useId, useState, type FormEvent } from "react";
import { Info, LifeBuoy, OctagonAlert, PlusIcon, Send, TriangleAlert } from "@/assets/icons";
import {
  Button,
  cx,
  EmptyState,
  ErrorState,
  Field,
  Modal,
  PageHeader,
  SectionHeader,
  StatusBadge,
  Table,
  TableCell,
  TableLink,
  TableRow,
  TableSkeleton,
  TextArea,
  useToast,
} from "@/components/ui";
import { useAnnouncements, useOpenTicket, useTickets } from "@/hooks/use-support";
import { ApiError } from "@/lib/api-client";
import { formText as text } from "@/lib/form";
import { formatDate } from "@/lib/format";

/*
  Help for a signed-in member: news from the hub and their tickets (owners and admins see the company's) as a table.
  "Ask for help" opens a dialog to open a new one. The hub's support team answers; answers appear on the ticket and
  by email.
*/

const LEVELS = {
  info: { icon: Info, prefix: "", look: "border-line bg-surface-raised text-accent" },
  warning: { icon: TriangleAlert, prefix: "Notice: ", look: "border-warning/30 bg-warning-soft text-warning" },
  critical: { icon: OctagonAlert, prefix: "Important: ", look: "border-danger/30 bg-danger-soft text-danger" },
} as const;
const TICKET_COLUMNS = [{ label: "Subject" }, { label: "Updated" }, { label: "Status" }];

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

function NewTicketDialog({ slug, isOpen, onClose }: { slug: string; isOpen: boolean; onClose: () => void }) {
  const open = useOpenTicket(slug);
  const toast = useToast();
  const formId = useId();
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    open.mutate(
      { subject: text(data, "subject"), body: text(data, "body") },
      {
        onSuccess: () => {
          onClose();
          toast("Sent. We'll answer here and by email.");
        },
      },
    );
  }
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ask for help"
      description="We answer here and by email."
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} icon={Send} isLoading={open.isPending}>
            {open.isPending ? "Sending…" : "Send"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-4" aria-label="Ask for help">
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
      </form>
    </Modal>
  );
}

function Tickets({ slug }: { slug: string }) {
  const { data, error, isPending } = useTickets(slug);
  return (
    <section aria-labelledby="tickets-heading">
      <SectionHeader id="tickets-heading" title="Your tickets" />
      {isPending ? <TableSkeleton caption="Your tickets" columns={TICKET_COLUMNS} rows={3} /> : null}
      {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
      {data?.length === 0 ? (
        <EmptyState title="No tickets yet" icon={LifeBuoy}>
          Questions you send appear here, with our answers.
        </EmptyState>
      ) : null}
      {data?.length ? (
        <Table caption="Your tickets" columns={TICKET_COLUMNS}>
          {data.map((t) => (
            <TableRow key={t.id}>
              <TableCell>
                <TableLink href={`/support/${t.id}`}>{t.subject}</TableLink>
              </TableCell>
              <TableCell isMuted className="whitespace-nowrap">
                {formatDate(t.updatedAt)}
              </TableCell>
              <TableCell>
                <StatusBadge status={t.status} />
              </TableCell>
            </TableRow>
          ))}
        </Table>
      ) : null}
    </section>
  );
}

export function SupportCenter({ slug }: { slug: string }) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <div>
      <PageHeader
        title="Help"
        description="News from our team, your questions and our answers."
        actions={
          <Button icon={PlusIcon} onPress={() => setIsAsking(true)}>
            Ask for help
          </Button>
        }
      />
      <NewTicketDialog slug={slug} isOpen={isAsking} onClose={() => setIsAsking(false)} />
      <div className="flex flex-col gap-10">
        <Announcements slug={slug} />
        <Tickets slug={slug} />
      </div>
    </div>
  );
}
