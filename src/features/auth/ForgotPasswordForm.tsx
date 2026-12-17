"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Mail } from "@/assets/icons";
import { AUTH_LINK, AuthPanel } from "@/components/layout/AuthPanel";
import { Button, ErrorState, Field, SuccessNotice } from "@/components/ui";
import { useRequestPasswordReset } from "@/hooks/use-session";
import { ApiError } from "@/lib/api-client";

/*
  Ask for a reset link. The answer is the same whether or not the email has an
  account (nobody can probe for accounts), so the confirmation says "if".
*/

const HTTP_TOO_MANY = 429;

const BackToSignIn = () => (
  <Link href="/login" className={AUTH_LINK}>
    Back to sign in
  </Link>
);

export function ForgotPasswordForm() {
  const ask = useRequestPasswordReset();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email");
    // The emailed link comes back to this site (each tenant's own address)
    ask.mutate({ email: typeof email === "string" ? email.trim() : "", redirectTo: `${window.location.origin}/reset-password` });
  }

  if (ask.isSuccess) {
    return (
      <AuthPanel headingId="forgot-heading" title="Check your email" footer={<BackToSignIn />}>
        <SuccessNotice>If there is an account for that email, we sent a link to choose a new password. It works once, for 30 minutes.</SuccessNotice>
      </AuthPanel>
    );
  }

  const error = ask.error instanceof ApiError ? ask.error : null;
  return (
    <AuthPanel
      headingId="forgot-heading"
      title="Forgot your password?"
      description="Enter your email and we will send you a link to choose a new one."
      footer={<BackToSignIn />}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5" aria-labelledby="forgot-heading" noValidate>
        <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@company.com" icon={Mail} isRequired />
        {error ? (
          <ErrorState message={error.status === HTTP_TOO_MANY ? "Too many requests. Try again in a minute." : error.message} requestId={error.requestId} />
        ) : null}
        <Button type="submit" isLoading={ask.isPending} isFullWidth>
          {ask.isPending ? "Sending…" : "Send the link"}
        </Button>
      </form>
    </AuthPanel>
  );
}
