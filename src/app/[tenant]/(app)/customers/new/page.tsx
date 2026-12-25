import { redirect } from "next/navigation";

/* Adding a customer is a dialog on the customer list now (ADR-0004); old links open it there. */
export default function NewCustomerPage() {
  redirect("/customers?new=1");
}
