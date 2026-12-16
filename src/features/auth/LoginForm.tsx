"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Button, ErrorState, Field } from "@/components/ui";
import { useSignIn } from "@/hooks/use-session";
import { ApiError } from "@/lib/api-client";

/* Email + password sign-in. On success: to the dashboard (or ?redirect=, same-site paths only). */

const safeRedirect = (target: string | null) => (target?.startsWith("/") && !target.startsWith("//") ? target : "/dashboard");

export function LoginForm({ redirectTo }: { redirectTo: string | null }) {
  const signIn = useSignIn();

  // A full page load, not router.push: the client router cached signed-out redirects (prefetches of
  // /dashboard → /login), and signing in should start from a clean state anyway
  function afterSignIn() {
    window.location.assign(safeRedirect(redirectTo));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => {
      const v = form.get(name);
      return typeof v === "string" ? v : "";
    };
    signIn.mutate({ email: value("email"), password: value("password") }, { onSuccess: () => afterSignIn() });
  }

  const error = signIn.error instanceof ApiError ? signIn.error : null;
  return (
    <form onSubmit={onSubmit} className="flex max-w-sm flex-col gap-4" aria-labelledby="login-heading" noValidate>
      <h1 id="login-heading" className="text-2xl font-semibold text-fg">
        Sign in
      </h1>
      <Field label="Email" name="email" type="email" autoComplete="email" isRequired />
      <Field label="Password" name="password" type="password" autoComplete="current-password" isRequired />
      {error ? <ErrorState message={error.status === 401 ? "Wrong email or password" : error.message} requestId={error.requestId} /> : null}
      <Button type="submit" isDisabled={signIn.isPending}>
        {signIn.isPending ? "Signing in…" : "Sign in"}
      </Button>
      <Link href="/forgot-password" className="text-fg underline">
        Forgot your password?
      </Link>
    </form>
  );
}
