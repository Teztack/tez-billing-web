import { redirect } from "next/navigation";

/* Counting stock is a sheet over the stock list now (ADR-0004); old links open it there. */
export default function Page() {
  redirect("/stock?count=1");
}
