import { redirect } from "next/navigation";

/* Adding a supplier is a dialog on the supplier list now (ADR-0004); old links open it there. */
export default function NewSupplierPage() {
  redirect("/suppliers?new=1");
}
