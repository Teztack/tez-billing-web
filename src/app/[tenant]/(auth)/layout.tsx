import type { ReactNode } from "react";
import { getSite } from "@/api/public/site.api";
import { PoweredByTeztack } from "@/components/brand/TeztackLogo";
import { StoreMark } from "@/components/layout/StoreMark";
import { serverEnv } from "@/config/env";

const REVALIDATE_S = 60;

/* Sign-in pages: the store's mark and name, then the centred panel on the grey page. */
export default async function AuthLayout({ children, params }: { children: ReactNode; params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const site = await getSite(tenant, { baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });
  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-12 sm:py-20">
      <p className="mb-8 flex items-center gap-2.5 font-semibold text-fg">
        <StoreMark name={site.name} />
        {site.name}
      </p>
      <main id="main" className="w-full flex-1">
        {children}
      </main>
      <div className="mt-12">
        <PoweredByTeztack />
      </div>
    </div>
  );
}
