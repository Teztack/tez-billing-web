"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { LockKeyhole, Mail } from "@/assets/icons";
import { AUTH_LINK, AuthPanel } from "@/components/layout/AuthPanel";
import { Button, ErrorState, Field } from "@/components/ui";
import { useSignIn } from "@/hooks/use-session";
import { ApiError } from "@/lib/api-client";

/* Email + password sign-in. On success: to the billing counter (or ?redirect=, same-site paths only). */

const safeRedirect = (target: string | null) => (target?.startsWith("/") && !target.startsWith("//") ? target : "/dashboard");

export function LoginForm({ redirectTo }: { redirectTo: string | null }) {
  const signIn = useSignIn();

  // A full page load, not router.push: the client router cached signed-out redirects (prefetches of
  // /pos → /login), and signing in should start from a clean state anyway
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
    <AuthPanel headingId="login-heading" title="Sign in" description="Welcome back. Sign in to open the counter.">
      <form onSubmit={onSubmit} className="flex flex-col gap-5" aria-labelledby="login-heading" noValidate>
        <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@store.com" icon={Mail} isRequired />
        <div className="flex flex-col gap-2">
          <Field label="Password" name="password" type="password" autoComplete="current-password" icon={LockKeyhole} isRequired />
          <Link href="/forgot-password" className={`self-end text-sm ${AUTH_LINK}`}>
            Forgot your password?
          </Link>
        </div>
        {error ? <ErrorState message={error.status === 401 ? "Wrong email or password" : error.message} requestId={error.requestId} /> : null}
        <Button type="submit" isLoading={signIn.isPending} isFullWidth>
          {signIn.isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthPanel>
  );
}
