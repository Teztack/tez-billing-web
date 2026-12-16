import { apiPath, request, type RequestOptions } from "@/lib/api-client";
import type { Site } from "../types";

/* Public zone: the store's public details. Server components pass { baseUrl } (API_URL); the browser omits it. */

export const getSite = async (slug: string, options?: RequestOptions) => (await request<{ data: Site }>(apiPath(slug, "public", "/site"), options)).data;
