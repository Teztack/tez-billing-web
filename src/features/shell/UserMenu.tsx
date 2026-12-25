"use client";

import { HelpIcon, SettingsIcon, SignOutIcon } from "@/assets/icons";
import { Menu } from "@/components/ui";
import { useMe } from "@/hooks/use-billing";
import { useSignOut } from "@/hooks/use-session";
import { ROLE_LABEL } from "@/lib/retail";

/* The signed-in person at the right of the top bar: initials and name; the menu has settings, help and sign out. */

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
  const name = me.name || me.email;
  return (
    <Menu
      label={`Account: ${name}`}
      trigger={
        <span className="flex items-center gap-2">
          <span aria-hidden className="grid size-8 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-fg">
            {initialsOf(name)}
          </span>
          <span className="hidden text-left sm:block">
            <span className="block max-w-32 truncate text-sm font-medium text-fg">{name}</span>
            <span className="block text-xs text-muted">{ROLE_LABEL[me.role]}</span>
          </span>
        </span>
      }
      items={[
        { label: "Settings", icon: SettingsIcon, href: "/settings" },
        { label: "Help and support", icon: HelpIcon, href: "/support" },
        { label: "Sign out", icon: SignOutIcon, onSelect: () => signOut.mutate(undefined, { onSuccess: () => window.location.assign("/login") }) },
      ]}
    />
  );
}
