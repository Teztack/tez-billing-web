import type { ReactNode } from "react";
import { getSite } from "@/api/public/site.api";
import { PoweredByTeztack } from "@/components/brand/TeztackLogo";
import { serverEnv } from "@/config/env";

const REVALIDATE_S = 60;

/* Sign-in pages: the store's name and one centred card on the grey page. */
export default async function AuthLayout({ children, params }: { children: ReactNode; params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const site = await getSite(tenant, { baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-page p-4">
      <p className="flex items-center gap-2 font-semibold text-fg">
        <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-md bg-accent text-xs font-bold text-accent-fg">
          {site.name.slice(0, 1).toUpperCase()}
        </span>
        {site.name}
      </p>
      <main id="main" className="w-full max-w-sm rounded-card border border-line bg-surface p-6 shadow-sm">
        {children}
      </main>
      <PoweredByTeztack />
    </div>
  );
}
