import type { ReactNode } from "react";

/*
  The frame of the sign-in, forgot- and reset-password screens: the one h1, a line of context, the form (children)
  in a card, and a footer for the secondary link. The store's mark and name sit above it (the auth layout).
*/
export function AuthPanel({
  headingId,
  title,
  description,
  footer,
  children,
}: {
  headingId: string;
  title: string;
  description?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center">
      <h1 id={headingId} className="text-center text-2xl font-semibold text-fg">
        {title}
      </h1>
      {description ? <div className="mt-2 text-center text-sm text-muted">{description}</div> : null}
      {children ? <div className="mt-8 w-full rounded-card border border-line bg-surface-raised p-6 shadow-card sm:p-7">{children}</div> : null}
      {footer ? <div className="mt-6 text-center text-sm text-muted">{footer}</div> : null}
    </div>
  );
}

/** The quiet text link used under auth forms ("Back to sign in"). */
export const AUTH_LINK = "font-medium text-accent underline underline-offset-4 hover:no-underline";
