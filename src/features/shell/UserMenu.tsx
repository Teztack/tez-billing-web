"use client";

import { SignOutIcon } from "@/assets/icons";
import { useMe } from "@/hooks/use-billing";
import { useSignOut } from "@/hooks/use-session";
import { ROLE_LABEL } from "@/lib/retail";

/* The signed-in person at the bottom of the sidebar: initials, name, role, and sign out. */

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toUpperCase())
    .join("");

export function UserMenu({ slug }: { slug: string }) {
  const { data: me } = useMe(slug);
  const signOut = useSignOut();
  if (!me) return null;
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line p-2">
      <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-raised text-xs font-semibold text-fg">
        {initialsOf(me.name || me.email)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-fg">{me.name || me.email}</span>
        <span className="block truncate text-xs text-muted">{ROLE_LABEL[me.role]}</span>
      </span>
      <button
        type="button"
        aria-label="Sign out"
        onClick={() => signOut.mutate(undefined, { onSuccess: () => window.location.assign("/login") })}
        className="rounded-md p-1.5 text-muted hover:bg-surface-raised hover:text-fg [&_svg]:size-4"
      >
        <SignOutIcon aria-hidden="true" />
      </button>
    </div>
  );
}
