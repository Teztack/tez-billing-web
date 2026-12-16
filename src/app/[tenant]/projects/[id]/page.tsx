import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicProject, getSite } from "@/api/public/projects.api";
import { serverEnv } from "@/config/env";
import { ProjectDetail } from "@/features/projects/ProjectDetail";
import { ApiError } from "@/lib/api-client";
import { pageMetadata } from "@/lib/seo";
import { tenantUrl } from "@/config/site";

const REVALIDATE_S = 60;
type Props = { params: Promise<{ tenant: string; id: string }> };
const api = () => ({ baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });

async function load(tenant: string, id: string) {
  return getPublicProject(tenant, id, api()).catch((err: unknown) => {
    if (err instanceof ApiError && (err.status === 404 || err.status === 422)) notFound();
    throw err;
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant, id } = await params;
  const [site, project] = await Promise.all([getSite(tenant, api()), load(tenant, id)]);
  return pageMetadata(
    { title: project.name, description: project.description || project.name, path: `/projects/${id}` },
    { name: site.name, baseUrl: tenantUrl(tenant) },
  );
}

export default async function ProjectPage({ params }: Props) {
  const { tenant, id } = await params;
  const [site, project] = await Promise.all([getSite(tenant, api()), load(tenant, id)]);
  return <ProjectDetail project={project} timeZone={site.timezone} />;
}
