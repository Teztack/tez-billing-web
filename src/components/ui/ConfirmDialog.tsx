"use client";

import type { ReactNode } from "react";
import { Button } from "./Button";
import { Modal } from "./Modal";

/*
  Asks before something that can't be undone (cancel a bill, void a payment, archive). Put a reason field or a
  warning in `children`; the error from the request shows inside, next to the action.

    <ConfirmDialog isOpen={isOpen} onClose={close} title="Void this expense?" confirmLabel="Void expense"
      isLoading={voiding.isPending} onConfirm={() => voiding.mutate(…)}>…</ConfirmDialog>
*/

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  confirmLabel: string;
  /** What keeps things as they are ("Keep it"). */
  cancelLabel?: string;
  onConfirm: () => void;
  isLoading?: boolean;
  isConfirmDisabled?: boolean;
  /** Danger for destructive actions (the default), primary for a plain yes. */
  tone?: "danger" | "primary";
  error?: string | null;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel = "Keep it",
  onConfirm,
  isLoading,
  isConfirmDisabled,
  tone = "danger",
  error,
}: ConfirmDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            {cancelLabel}
          </Button>
          <Button variant={tone} isLoading={isLoading} isDisabled={isConfirmDisabled} onPress={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {children}
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
