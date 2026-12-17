"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LockKeyhole } from "@/assets/icons";
import { AUTH_LINK, AuthPanel } from "@/components/layout/AuthPanel";
import { Button, ErrorState, Field, LinkButton, SuccessNotice } from "@/components/ui";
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
  <Link href="/forgot-password" className={AUTH_LINK}>
    Send a new link
  </Link>
);

export function ResetPasswordForm({ token }: { token: string | null }) {
  const reset = useResetPassword();
  const [problem, setProblem] = useState<string | null>(null);

  if (!token) {
    return (
      <AuthPanel
        headingId="reset-heading"
        title="This link is incomplete"
        description="Open the link from the email again, or ask for a new one."
        footer={<RequestAgain />}
      />
    );
  }

  if (reset.isSuccess) {
    return (
      <AuthPanel headingId="reset-heading" title="Password changed">
        <div className="flex flex-col gap-5">
          <SuccessNotice>You are signed out on every device. Sign in with your new password.</SuccessNotice>
          <LinkButton href="/login" variant="primary" className="w-full">
            Sign in
          </LinkButton>
        </div>
      </AuthPanel>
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
    <AuthPanel
      headingId="reset-heading"
      title="Choose a new password"
      description={`At least ${MIN_PASSWORD} characters.`}
      footer={isExpired ? <RequestAgain /> : null}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5" aria-labelledby="reset-heading" noValidate>
        <Field label="New password" name="password" type="password" autoComplete="new-password" icon={LockKeyhole} isRequired error={problem ?? undefined} />
        <Field label="Repeat the new password" name="confirm" type="password" autoComplete="new-password" icon={LockKeyhole} isRequired />
        {error ? <ErrorState message={isExpired ? "This link has expired or was already used." : error.message} requestId={error.requestId} /> : null}
        <Button type="submit" isLoading={reset.isPending} isFullWidth>
          {reset.isPending ? "Saving…" : "Save the new password"}
        </Button>
      </form>
    </AuthPanel>
  );
}
