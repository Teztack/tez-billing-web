import { redirect } from "next/navigation";

/* A new style is a sheet over the catalog now (ADR-0004); old links open it there. */
export default function Page() {
  redirect("/catalog?new=1");
}
