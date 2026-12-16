import { apiPath, request, type RequestOptions } from "@/lib/api-client";
import type { Paged, Project } from "../types";
import type { Site } from "../types";

/* Public zone: anyone. Server components pass { baseUrl } (API_URL); the browser omits it. */

export const listPublicProjects = (slug: string, page = 1, options?: RequestOptions) =>
  request<Paged<Project>>(apiPath(slug, "public", `/projects?page=${page}&pageSize=12`), options);

export const getPublicProject = async (slug: string, id: string, options?: RequestOptions) =>
  (await request<{ data: Project }>(apiPath(slug, "public", `/projects/${encodeURIComponent(id)}`), options)).data;

export const getSite = async (slug: string, options?: RequestOptions) => (await request<{ data: Site }>(apiPath(slug, "public", "/site"), options)).data;
