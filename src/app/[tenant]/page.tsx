import type { Metadata } from "next";
import { getSite, listPublicProjects } from "@/api/public/projects.api";
import { serverEnv } from "@/config/env";
import { ProjectList } from "@/features/projects/ProjectList";
import { pageMetadata } from "@/lib/seo";
import { tenantUrl } from "@/config/site";

const REVALIDATE_S = 60;
type Props = { params: Promise<{ tenant: string }> };
const api = () => ({ baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant } = await params;
  const site = await getSite(tenant, api());
  return pageMetadata({ title: "Projects", description: `Public projects of ${site.name}.`, path: "/" }, { name: site.name, baseUrl: tenantUrl(tenant) });
}

export default async function TenantHome({ params }: Props) {
  const { tenant } = await params;
  return <ProjectList result={await listPublicProjects(tenant, 1, api())} />;
}
