"use client";

import { useState, type ReactNode } from "react";
import { Pencil } from "@/assets/icons";
import { Button, Card, Modal } from "@/components/ui";

/*
  A settings section shown as what is set now, with "Edit" opening the form in a dialog (ADR-0004). The form gets
  `close` to call once it has saved.
*/

export function EditableSection({
  title,
  description,
  summary,
  editLabel = "Edit",
  children,
}: {
  title: string;
  description: string;
  summary: Array<[label: string, value: ReactNode]>;
  editLabel?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <Card
      as="section"
      title={title}
      description={description}
      actions={
        <Button variant="secondary" icon={Pencil} onPress={() => setIsOpen(true)}>
          {editLabel}
        </Button>
      }
    >
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {summary.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-subtle">{label}</dt>
            <dd className="mt-0.5 truncate text-sm text-fg">{value === "" || value === null ? "—" : value}</dd>
          </div>
        ))}
      </dl>
      <Modal isOpen={isOpen} onClose={close} title={title} description={description} size="lg">
        {isOpen ? children(close) : null}
      </Modal>
    </Card>
  );
}
