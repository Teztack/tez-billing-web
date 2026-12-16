"use client";

import { useQuery } from "@tanstack/react-query";
import { listMyProjects } from "@/api/account/projects.api";

/** The signed-in member's projects in this workspace (cached per slug). */
export const useMyProjects = (slug: string) => useQuery({ queryKey: ["my-projects", slug], queryFn: () => listMyProjects(slug) });
