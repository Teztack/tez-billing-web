import type { ReactNode } from "react";

/*
  A titled part of a long form inside a dialog or sheet ("Supplier's bill", "Items", "Sizes and colours"):
  a small heading and a line of context, without a card (dialogs don't nest cards).
*/
export function FormSection({ title, description, children }: { title: ReactNode; description?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h3 className="text-sm font-semibold text-fg">{title}</h3>
        {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
