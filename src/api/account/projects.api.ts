import { apiPath, request } from "@/lib/api-client";
import type { Project } from "../types";

/* Account zone: the signed-in member (cookie sent through the /api proxy). */

export type MyProject = Project & { role: "lead" | "contributor" };

export const listMyProjects = async (slug: string) => (await request<{ data: MyProject[] }>(apiPath(slug, "account", "/projects"))).data;
