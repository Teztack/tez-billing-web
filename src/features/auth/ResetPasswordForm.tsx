"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, ErrorState, Field } from "@/components/ui";
import { useResetPassword } from "@/hooks/use-session";
import { ApiError } from "@/lib/api-client";

/*
  Choose a new password from the emailed link (/reset-password?token=…).
  Success signs the person out everywhere (the API ends every session), so it
  ends on "sign in with your new password".
*/

/** Same minimum as the API (lib/auth.ts): checked here only to answer faster. */
const MIN_PASSWORD = 10;
const HTTP_BAD_REQUEST = 400;

function tooShortOrDifferent(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters`;
  return password === confirm ? null : "The two passwords are not the same";
}

const RequestAgain = () => (
  <Link href="/forgot-password" className="text-fg underline">
    Send a new link
  </Link>
);

export function ResetPasswordForm({ token }: { token: string | null }) {
  const reset = useResetPassword();
  const [problem, setProblem] = useState<string | null>(null);

  if (!token) {
    return (
      <section className="flex max-w-sm flex-col gap-4" aria-labelledby="reset-heading">
        <h1 id="reset-heading" className="text-2xl font-semibold text-fg">
          This link is incomplete
        </h1>
        <p className="text-fg">Open the link from the email again, or ask for a new one.</p>
        <RequestAgain />
      </section>
    );
  }

  if (reset.isSuccess) {
    return (
      <section className="flex max-w-sm flex-col gap-4" aria-labelledby="reset-heading">
        <h1 id="reset-heading" className="text-2xl font-semibold text-fg">
          Password changed
        </h1>
        <p role="status" className="text-fg">
          You are signed out on every device. Sign in with your new password.
        </p>
        <Link href="/login" className="text-fg underline">
          Sign in
        </Link>
      </section>
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => {
      const v = form.get(name);
      return typeof v === "string" ? v : "";
    };
    const found = tooShortOrDifferent(value("password"), value("confirm"));
    setProblem(found);
    if (!found && token) reset.mutate({ token, newPassword: value("password") });
  }

  const error = reset.error instanceof ApiError ? reset.error : null;
  const isExpired = error?.status === HTTP_BAD_REQUEST;
  return (
    <form onSubmit={onSubmit} className="flex max-w-sm flex-col gap-4" aria-labelledby="reset-heading" noValidate>
      <h1 id="reset-heading" className="text-2xl font-semibold text-fg">
        Choose a new password
      </h1>
      <Field label="New password" name="password" type="password" autoComplete="new-password" isRequired error={problem ?? undefined} />
      <Field label="Repeat the new password" name="confirm" type="password" autoComplete="new-password" isRequired />
      {error ? <ErrorState message={isExpired ? "This link has expired or was already used." : error.message} requestId={error.requestId} /> : null}
      {isExpired ? <RequestAgain /> : null}
      <Button type="submit" isDisabled={reset.isPending}>
        {reset.isPending ? "Saving…" : "Save the new password"}
      </Button>
    </form>
  );
}
