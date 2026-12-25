import { redirect } from "next/navigation";

/* Importing items is a sheet over the catalog now (ADR-0004); old links open it there. */
export default function Page() {
  redirect("/catalog?import=1");
}
