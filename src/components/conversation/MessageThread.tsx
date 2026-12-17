import { Headset } from "@/assets/icons";
import { cx } from "@/components/ui";
import { formatDate } from "@/lib/format";

/* A support conversation: who wrote, when, and what. Answers from the support team are marked. */

export interface ThreadMessage {
  id: string;
  authorName: string;
  isFromSupport: boolean;
  createdAt: string;
  body: string;
}

function Avatar({ name, isSupport }: { name: string; isSupport: boolean }) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold",
        isSupport ? "bg-accent-soft text-accent" : "bg-surface-sunken text-muted",
      )}
    >
      {isSupport ? <Headset className="size-4" /> : name.charAt(0).toUpperCase()}
    </span>
  );
}

export function MessageThread({ messages }: { messages: ThreadMessage[] }) {
  return (
    <ol className="flex flex-col gap-4">
      {messages.map((m) => (
        <li key={m.id} className="flex gap-3">
          <Avatar name={m.authorName} isSupport={m.isFromSupport} />
          <div
            className={cx("min-w-0 flex-1 rounded-card border p-4", m.isFromSupport ? "border-accent/20 bg-accent-soft/40" : "border-line bg-surface-raised")}
          >
            <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
              <span className="font-medium text-fg">{m.isFromSupport ? `${m.authorName} (support)` : m.authorName}</span>
              <time dateTime={m.createdAt} className="text-xs text-subtle">
                {formatDate(m.createdAt)}
              </time>
            </p>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-fg">{m.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
