import { redirect } from "next/navigation";

/* The store's home is the billing counter (signed-out visitors are sent to /login by the middleware). */
export default function TenantHome() {
  redirect("/pos");
}
