"use client";

import { SignOutIcon } from "@/assets/icons";
import { Button } from "@/components/ui";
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
    <div className="flex items-center gap-3 rounded-card border border-line bg-surface-raised p-2 shadow-card">
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-sunken text-xs font-semibold text-fg">
        {initialsOf(me.name || me.email)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-fg">{me.name || me.email}</span>
        <span className="block truncate text-xs text-subtle">{ROLE_LABEL[me.role]}</span>
      </span>
      <Button
        variant="ghost"
        size="sm"
        label="Sign out"
        className="px-2"
        isLoading={signOut.isPending}
        onPress={() => signOut.mutate(undefined, { onSuccess: () => window.location.assign("/login") })}
      >
        {signOut.isPending ? null : <SignOutIcon aria-hidden />}
      </Button>
    </div>
  );
}
