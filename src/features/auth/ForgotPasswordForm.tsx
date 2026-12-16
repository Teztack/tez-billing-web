"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Button, ErrorState, Field } from "@/components/ui";
import { useRequestPasswordReset } from "@/hooks/use-session";
import { ApiError } from "@/lib/api-client";

/*
  Ask for a reset link. The answer is the same whether or not the email has an
  account (nobody can probe for accounts), so the confirmation says "if".
*/

const HTTP_TOO_MANY = 429;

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
      <section className="flex max-w-sm flex-col gap-4" aria-labelledby="forgot-heading">
        <h1 id="forgot-heading" className="text-2xl font-semibold text-fg">
          Check your email
        </h1>
        <p role="status" className="text-fg">
          If there is an account for that email, we sent a link to choose a new password. It works once, for 30 minutes.
        </p>
        <Link href="/login" className="text-fg underline">
          Back to sign in
        </Link>
      </section>
    );
  }

  const error = ask.error instanceof ApiError ? ask.error : null;
  return (
    <form onSubmit={onSubmit} className="flex max-w-sm flex-col gap-4" aria-labelledby="forgot-heading" noValidate>
      <h1 id="forgot-heading" className="text-2xl font-semibold text-fg">
        Forgot your password?
      </h1>
      <p className="text-fg">Enter your email and we will send you a link to choose a new one.</p>
      <Field label="Email" name="email" type="email" autoComplete="email" isRequired />
      {error ? (
        <ErrorState message={error.status === HTTP_TOO_MANY ? "Too many requests. Try again in a minute." : error.message} requestId={error.requestId} />
      ) : null}
      <Button type="submit" isDisabled={ask.isPending}>
        {ask.isPending ? "Sending…" : "Send the link"}
      </Button>
      <Link href="/login" className="text-fg underline">
        Back to sign in
      </Link>
    </form>
  );
}
