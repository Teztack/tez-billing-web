import { cx } from "@/components/ui";

/* A store's mark until it uploads a logo: its first letter on a near-black tile. */
export function StoreMark({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center rounded-control bg-primary font-semibold text-primary-fg",
        size === "lg" ? "size-10 text-base" : "size-8 text-sm",
      )}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
